import { defineSecret } from "firebase-functions/params";

export const GOOGLE_PACKAGE_NAME = defineSecret("GOOGLE_PACKAGE_NAME");

export const GOOGLE_SECRETS = [GOOGLE_PACKAGE_NAME];
