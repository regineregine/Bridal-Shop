Certificate authorities the API trusts when it connects to the production database over TLS.

- `isrgrootx1.pem`: Let's Encrypt's ISRG Root X1, which signs TiDB Cloud's certificates.
  SHA-256 fingerprint `96:BC:EC:06:26:49:76:F3:74:60:77:9A:CF:28:C5:A7:CF:E8:A3:C0:AA:E1:1A:8F:FC:EE:05:C0:BD:DF:08:C6`
  (copied from the CA bundle that ships with Git for Windows; valid until 2035).

A CA certificate is public, not a secret, so it is committed and deployed with the API.
`MYSQL_ATTR_SSL_CA=certs/isrgrootx1.pem` points Laravel at it. With another database provider,
save that provider's CA certificate here and change the variable.
