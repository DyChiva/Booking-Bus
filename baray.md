Overview
Baray is an API integration service for Cambodia that allows merchants to connect with multiple local banks through a single technical integration. Instead of building and maintaining separate integrations with each bank, you integrate once with Baray's unified API and gain access to all supported bank payment methods.

Supported Banks & Payment Methods
Bank	Code	Payment Methods
ABA Bank	aba	KHQR, Card Payment, Deeplink
ACLEDA Bank	acleda	KHQR, Deeplink
Sathapana Bank	spn	KHQR
Wing	wing	Mobile Wallet
KHQR (Khmer QR) is Cambodia's national QR payment standard regulated by the National Bank of Cambodia.

Supported Currencies
USD
Min: $0.03
United States Dollar

KHR
Min: 100 KHR
Cambodian Riel

API Endpoints
Baray has a minimal API surface — only two integration points:

Method	Endpoint	Purpose
POST	/pay	Create a payment intent
POST	Webhook to YOUR server	Receive payment confirmation
Base URL: https://api.baray.io


Authentication
Each API key comes with three credential values, all required for integration:

Credential	Description	Example
api_key	Public identifier, sent in request headers	bry_live_abc123...
sk	Secret key for AES-256-CBC encryption (Base64, 32 bytes)	K7gNU3sdo+OL0wNh...
iv	Initialization vector for AES-256-CBC (Base64, 16 bytes)	dGhpcyBpcyBhIHRl...
Save all three credentials securely. The sk and iv are shown only once during key creation.

Credential Format
{
  "api_key": "bry_live_xxxxxxxxxxxxxxxxxxxx",
  "secret_key": {
    "sk": "Base64EncodedSecretKey32Bytes...",
    "iv": "Base64EncodedIV16Bytes..."
  }
}

Key Environments
Environment	Description
DEVELOPMENT	For testing and development
PRODUCTION	Live payments with real money
UAT	User Acceptance Testing
How to Authenticate
Include your API key in the request header:

x-api-key: your_api_key_here


Payment Flow
The complete payment lifecycle from intent creation to completion:

1
Merchant creates Intent

Send encrypted payment request to Baray

2
Baray returns Intent

Receive intent_id and payment details

3
Redirect customer

Send customer to pay.baray.io/{intent_id}

4
Customer selects bank

Customer chooses their preferred payment method

5
Customer pays

Completes payment in their banking app

6
Bank callback

Bank notifies Baray of payment status

7
Webhook notification

Baray sends webhook to your callback URL

8
Redirect customer

Customer is redirected to your success URL

Integration Summary
Your Server                    Baray                         Customer
    |                            |                              |
    |-- POST /pay (encrypted) -->|                              |
    |<-- { intent_id } ----------|                              |
    |                            |                              |
    |-- Redirect to pay.baray.io ------------------------------+|
    |                            |                              |
    |                            |<-- Customer pays ------------|
    |                            |                              |
    |<-- Webhook (encrypted) ----|                              |
    |                            |                              |
    |-- Update order status      |                              |



    Create Payment Intent
To initiate a payment, send an encrypted payload to the POST /pay endpoint.

Request Format
Endpoint: POST /pay

Headers:

Content-Type: application/json
x-api-key: your_api_key

Body:

{
  "data": "<encrypted_payload>"
}

Payload to Encrypt
{
  "amount": "10.00",
  "currency": "USD",
  "order_id": "ORDER-12345",
  "tracking": {
    "customer_id": "cust_123",
    "product": "Premium Plan"
  },
  "order_details": {
    "items": [{ "name": "Item 1", "price": 10.00 }]
  },
  "custom_success_url": "https://yoursite.com/payment/success"
}

Field	Type	Required	Description
amount	string		Payment amount (USD min: 0.03, KHR min: 100)
currency	string		USD or KHR
order_id	string		Your unique order identifier
tracking	object	No	Custom metadata for your reference
order_details	object	No	Order items and details
custom_success_url	string	No	Override default success redirect URL
Response
{
  "_id": "itn-01234567-89ab-cdef-0123-456789abcdef",
  "org_id": "org-01234567-89ab-cdef-0123-456789abcdef",
  "order_id": "ORDER-12345",
  "amount": "10.00",
  "currency": "USD",
  "target": "PRODUCTION",
  "tracking": { ... },
  "created_at": "2025-12-03T10:30:00Z"
}

After receiving the response, redirect your customer to:

https://pay.baray.io/{intent_id}


Encrypting Request Payload
All payment payloads must be encrypted using AES-256-CBC with your sk and iv credentials.

Node.js
const crypto = require("crypto");

function encryptPayload(payload, sk, iv) {
  const key = Buffer.from(sk, "base64");
  const ivBuffer = Buffer.from(iv, "base64");
  const plaintext = JSON.stringify(payload);

  const cipher = crypto.createCipheriv("aes-256-cbc", key, ivBuffer);
  let encrypted = cipher.update(plaintext, "utf8");
  encrypted = Buffer.concat([encrypted, cipher.final()]);

  return encrypted.toString("base64");
}

// Usage:
const payload = {
  amount: "10.00",
  currency: "USD",
  order_id: "ORDER-12345",
  tracking: { customer_id: "cust_123" },
};

const encryptedData = encryptPayload(payload, YOUR_SK, YOUR_IV);

// Send to Baray:
fetch("https://api.baray.io/pay", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "x-api-key": YOUR_API_KEY,
  },
  body: JSON.stringify({ data: encryptedData }),
});

Python
from Crypto.Cipher import AES
from Crypto.Util.Padding import pad
import base64
import json

def encrypt_payload(payload, sk, iv):
    key = base64.b64decode(sk)
    iv_bytes = base64.b64decode(iv)
    plaintext = json.dumps(payload).encode('utf-8')

    cipher = AES.new(key, AES.MODE_CBC, iv_bytes)
    encrypted = cipher.encrypt(pad(plaintext, AES.block_size))

    return base64.b64encode(encrypted).decode('utf-8')

# Usage:
payload = {
    'amount': '10.00',
    'currency': 'USD',
    'order_id': 'ORDER-12345',
    'tracking': {'customer_id': 'cust_123'}
}

encrypted_data = encrypt_payload(payload, YOUR_SK, YOUR_IV)

# Send to Baray
response = requests.post(
    'https://api.baray.io/pay',
    headers={
        'Content-Type': 'application/json',
        'x-api-key': YOUR_API_KEY
    },
    json={'data': encrypted_data}
)



Webhook Notifications
When a payment is completed, Baray sends a POST request to your webhook_callback_url.

Webhook Payload
{
  "encrypted_order_id": "<aes_encrypted_order_id>",
  "bank": "aba"
}

Field	Description
encrypted_order_id	Your order_id encrypted with your secret key
bank	Bank that processed the payment (aba, acleda, spn, wing)
Decrypting — Node.js
const crypto = require("crypto");

function decryptOrderId(encryptedOrderId, sk, iv) {
  const key = Buffer.from(sk, "base64");
  const ivBuffer = Buffer.from(iv, "base64");
  const encryptedData = Buffer.from(encryptedOrderId, "base64");

  const decipher = crypto.createDecipheriv("aes-256-cbc", key, ivBuffer);
  let decrypted = decipher.update(encryptedData);
  decrypted = Buffer.concat([decrypted, decipher.final()]);

  return decrypted.toString("utf8");
}

// In your webhook handler:
app.post("/webhook/baray", (req, res) => {
  const { encrypted_order_id, bank } = req.body;

  const orderId = decryptOrderId(encrypted_order_id, YOUR_SK, YOUR_IV);

  // Update your order status
  // orderId is your original order_id
  // bank tells you which bank processed the payment

  res.status(200).send("OK");
});

Decrypting — Python
from Crypto.Cipher import AES
from Crypto.Util.Padding import unpad
import base64

def decrypt_order_id(encrypted_order_id, sk, iv):
    key = base64.b64decode(sk)
    iv_bytes = base64.b64decode(iv)
    encrypted_data = base64.b64decode(encrypted_order_id)

    cipher = AES.new(key, AES.MODE_CBC, iv_bytes)
    decrypted = unpad(cipher.decrypt(encrypted_data), AES.block_size)

    return decrypted.decode('utf-8')

# In your webhook handler:
@app.route('/webhook/baray', methods=['POST'])
def baray_webhook():
    data = request.json
    encrypted_order_id = data['encrypted_order_id']
    bank = data['bank']

    order_id = decrypt_order_id(encrypted_order_id, YOUR_SK, YOUR_IV)

    # Update your order status
    return 'OK', 200

Decrypting — PHP
function decryptOrderId($encryptedOrderId, $sk, $iv) {
    $key = base64_decode($sk);
    $ivBytes = base64_decode($iv);
    $encryptedData = base64_decode($encryptedOrderId);

    $decrypted = openssl_decrypt(
        $encryptedData,
        'aes-256-cbc',
        $key,
        OPENSSL_RAW_DATA,
        $ivBytes
    );

    return $decrypted;
}

// In your webhook handler:
$data = json_decode(file_get_contents('php://input'), true);
$encryptedOrderId = $data['encrypted_order_id'];
$bank = $data['bank'];

$orderId = decryptOrderId($encryptedOrderId, YOUR_SK, YOUR_IV);

// Update your order status
http_response_code(200);
echo 'OK';



Error Handling
HTTP Status Codes
Code	Description
200	Success
400	Bad Request — Invalid input or validation error
401	Unauthorized — Invalid or missing API key
404	Not Found — Intent or resource not found
422	Unprocessable Entity — Business logic error
500	Internal Server Error
Error Response Format
{
  "error": "Error message description"
}

Common Errors
Error	Cause	Solution
Unauthorized. Invalid API Key	API key not found	Check your API key
Unauthorized. Invalid encryption	Decryption failed	Verify sk/iv match
Invalid payload json format	Decrypted data isn't valid JSON	Check payload structure
Invalid amount	Amount is not a valid number	Use proper decimal format
USD amount must be >= 0.03	Amount too small	Increase amount
KHR amount must be >= 100	Amount too small	Increase amount
Invalid currency	Unknown currency	Use USD or KHR
Intent not found	Invalid intent_id	Check intent_id value



Best Practices
Security
Never expose your secret key (sk/iv) in client-side code
Always encrypt payloads server-side
Verify webhook payloads by decrypting successfully
Use HTTPS for all communications
Idempotency
Use unique order_id for each payment
Check if transaction exists before creating new intent
Handle duplicate webhooks gracefully
Reliability
Implement webhook retry handling
Store intent_id for payment tracking
Log all API responses for debugging
Amount Formatting
Always send amount as string with proper decimals
USD: 2 decimal places (e.g., "10.00")
KHR: 2 decimal places (e.g., "10000.00")
Testing
1. Create API keys with DEVELOPMENT target
2. Use development credentials for testing (no real money processed)
3. Create intent with test credentials
4. Redirect to pay.baray.io
5. Complete mock payment flow
6. Verify webhook is received
7. Check transaction status



Quick Reference
Required Credentials (All Three)
Credential	Where Used	Format
api_key	HTTP header (x-api-key)	String
sk	Encrypt request payload, decrypt webhook	Base64 (32 bytes decoded)
iv	Encrypt request payload, decrypt webhook	Base64 (16 bytes decoded)
Required Headers
Content-Type: application/json
x-api-key: <your_api_key>

ID Formats
Entity	Format	Example
Organization	org-{uuid}	org-01234567-89ab-...
Intent	itn-{uuid}	itn-01234567-89ab-...
Transaction	tx-{uuid}	tx-01234567-89ab-...
User	usr-{uuid}	usr-01234567-89ab-...
Bank	bank-{uuid}	bank-01234567-89ab-...
Payment Page URL

https://pay.baray.io/{intent_id}
API Base URL

https://api.baray.io

