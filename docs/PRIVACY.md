# Privacy and reporting

The offline demos use fictional titles. Open them directly from disk. The phone demo never sends commands to a TV.

On a real TV the control server can store viewing history, media URLs, pairing credentials and account tokens locally. Online integrations may contact metadata, weather and streaming providers. Keyboard dictation uses your phone's own keyboard service.

The phone remote uses HTTP on your home network. The QR code contains a private access link. Treat it like a password. Only use trusted networks and avoid entering sensitive information. Never publish QR codes or expose the service to the internet.

Share the retail model, software version, project revision and a short description of what worked. Remove serial numbers, network identifiers, account details, links, viewing history and credentials. Never post raw logs, screenshots containing codes, backups, firmware, build outputs or configuration files.

Before contributing, run `bash scripts/audit.sh` locally in a Git checkout and inspect your staged changes privately. Ignore rules cannot protect files Git already tracks. See [security](SECURITY.md).
