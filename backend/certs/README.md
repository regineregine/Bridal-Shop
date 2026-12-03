Put the database provider's CA certificate here (for Aiven: download "CA certificate" from the
service's Overview page and save it as `aiven-ca.pem`). A CA certificate is public, not a secret,
so it is committed and deployed with the API. Point `MYSQL_ATTR_SSL_CA` at `certs/aiven-ca.pem`.
