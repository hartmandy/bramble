# Apple Root Certificates

The App Store Server library needs Apple's root CAs to verify JWS signatures
on receipts and notifications. Download all four from
<https://www.apple.com/certificateauthority/> and place them here:

- `AppleComputerRootCertificate.cer`
- `AppleIncRootCertificate.cer`
- `AppleRootCA-G2.cer`
- `AppleRootCA-G3.cer`

Direct links:

- <https://www.apple.com/appleca/AppleIncRootCertificate.cer>
- <https://www.apple.com/certificateauthority/AppleRootCA-G2.cer>
- <https://www.apple.com/certificateauthority/AppleRootCA-G3.cer>
- <https://www.apple.com/appleca/AppleComputerRootCertificate.cer>

These are public certificates — safe to commit. They're loaded as buffers
at function cold start by `appleClient.ts`.
