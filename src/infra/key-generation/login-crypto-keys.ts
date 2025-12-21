import { generateKeyPairSync } from 'crypto';
// import * as fs from 'fs';
// import * as path from 'path';

//ECC key pair using secp256r1 curve --pratham
const { publicKey, privateKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048, // key size
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

// fs.writeFileSync(path.join(__dirname, 'ecc_public.pem'), publicKey);
// fs.writeFileSync(path.join(__dirname, 'ecc_private.pem'), privateKey);

// console.log('RSA Key Pair Generated!');
// console.log('Public Key -> ', publicKey);
// console.log('Private Key ->', privateKey);
