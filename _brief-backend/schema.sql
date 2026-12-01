CREATE TABLE IF NOT EXISTS receipts (
 id TEXT PRIMARY KEY,
 digest TEXT NOT NULL,
 ip TEXT NOT NULL,
 created INTEGER NOT NULL,
 status TEXT NOT NULL,
 message_id TEXT,
 error TEXT
);
CREATE INDEX IF NOT EXISTS receipt_created ON receipts(created);
CREATE INDEX IF NOT EXISTS receipt_ip_created ON receipts(ip,created);
