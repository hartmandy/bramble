/**
 * Wrapper around @apple/app-store-server-library.
 *
 * Provides:
 *  - getSubscriptionStatuses(): authoritative subscription state for a transaction
 *  - verifyNotification(): decodes a signed V2 notification payload
 *  - getDecodedTransaction(): decode a single transaction info JWS
 *
 * Sandbox vs Production: we try Production first and fall back to Sandbox
 * on the specific "transaction not found" / similar codes that indicate
 * the receipt belongs to the sandbox environment. This is Apple's
 * recommended pattern.
 */

import {
  AppStoreServerAPIClient,
  Environment,
  SignedDataVerifier,
  StatusResponse,
  ResponseBodyV2DecodedPayload,
  JWSTransactionDecodedPayload,
  JWSRenewalInfoDecodedPayload,
  APIException,
  APIError,
} from "@apple/app-store-server-library";
import * as fs from "fs";
import * as path from "path";
import {
  APPLE_BUNDLE_ID,
  APPLE_ISSUER_ID,
  APPLE_KEY_ID,
  APPLE_PRIVATE_KEY,
} from "./config";

let cachedRootCerts: Buffer[] | null = null;

function loadRootCerts(): Buffer[] {
  if (cachedRootCerts) return cachedRootCerts;
  const dir = path.join(__dirname, "certs");
  const files = [
    "AppleIncRootCertificate.cer",
    "AppleComputerRootCertificate.cer",
    "AppleRootCA-G2.cer",
    "AppleRootCA-G3.cer",
  ];
  cachedRootCerts = files
    .map((f) => path.join(dir, f))
    .filter((p) => fs.existsSync(p))
    .map((p) => fs.readFileSync(p));
  if (cachedRootCerts.length === 0) {
    throw new Error(
      "Apple root certificates not found in functions/src/apple/certs/. " +
        "See certs/README.md for download instructions.",
    );
  }
  return cachedRootCerts;
}

interface ClientBundle {
  client: AppStoreServerAPIClient;
  verifier: SignedDataVerifier;
  environment: Environment;
}

let cachedClients: { production: ClientBundle; sandbox: ClientBundle } | null =
  null;

function getClients(): { production: ClientBundle; sandbox: ClientBundle } {
  if (cachedClients) return cachedClients;
  const issuerId = APPLE_ISSUER_ID.value();
  const keyId = APPLE_KEY_ID.value();
  const signingKey = APPLE_PRIVATE_KEY.value();
  const bundleId = APPLE_BUNDLE_ID.value();

  const rootCerts = loadRootCerts();

  const make = (env: Environment): ClientBundle => ({
    client: new AppStoreServerAPIClient(signingKey, keyId, issuerId, bundleId, env),
    verifier: new SignedDataVerifier(
      rootCerts,
      true, // enableOnlineChecks (revocation list)
      env,
      bundleId,
    ),
    environment: env,
  });

  cachedClients = {
    production: make(Environment.PRODUCTION),
    sandbox: make(Environment.SANDBOX),
  };
  return cachedClients;
}

function isNotFoundError(err: unknown): boolean {
  if (err instanceof APIException) {
    // 4040010 = "Transaction id not found" — typical signal that this is a sandbox receipt
    // hitting production. Apple recommends fallback on these codes.
    return (
      err.apiError === APIError.TRANSACTION_ID_NOT_FOUND ||
      err.httpStatusCode === 404
    );
  }
  return false;
}

/**
 * Look up the subscription statuses for a transaction. Returns the bundle's
 * environment alongside the response so callers know whether this was a
 * sandbox or production purchase.
 */
export async function getSubscriptionStatuses(
  transactionId: string,
): Promise<{ response: StatusResponse; environment: Environment }> {
  const { production, sandbox } = getClients();
  try {
    const response = await production.client.getAllSubscriptionStatuses(
      transactionId,
    );
    return { response, environment: production.environment };
  } catch (err) {
    if (isNotFoundError(err)) {
      const response = await sandbox.client.getAllSubscriptionStatuses(
        transactionId,
      );
      return { response, environment: sandbox.environment };
    }
    throw err;
  }
}

/**
 * Decode a JWS-signed transaction info payload.
 * Tries production verifier first, falls back to sandbox.
 */
export async function getDecodedTransaction(
  signedTransactionInfo: string,
): Promise<JWSTransactionDecodedPayload> {
  const { production, sandbox } = getClients();
  try {
    return await production.verifier.verifyAndDecodeTransaction(
      signedTransactionInfo,
    );
  } catch {
    return await sandbox.verifier.verifyAndDecodeTransaction(
      signedTransactionInfo,
    );
  }
}

/**
 * Decode a JWS-signed renewal info payload.
 */
export async function getDecodedRenewalInfo(
  signedRenewalInfo: string,
): Promise<JWSRenewalInfoDecodedPayload> {
  const { production, sandbox } = getClients();
  try {
    return await production.verifier.verifyAndDecodeRenewalInfo(
      signedRenewalInfo,
    );
  } catch {
    return await sandbox.verifier.verifyAndDecodeRenewalInfo(
      signedRenewalInfo,
    );
  }
}

/**
 * Verify and decode a V2 notification payload. Apple posts these as
 * a `signedPayload` JWS string in the request body.
 */
export async function verifyNotification(
  signedPayload: string,
): Promise<ResponseBodyV2DecodedPayload> {
  const { production, sandbox } = getClients();
  try {
    return await production.verifier.verifyAndDecodeNotification(signedPayload);
  } catch {
    return await sandbox.verifier.verifyAndDecodeNotification(signedPayload);
  }
}
