import {isIP} from 'node:net';
// Opt in only when the local proxy overwrites X-Real-IP (not forwards an untrusted header).
export function clientAddress(req,trustProxy=process.env.TRUST_PROXY==='1'){
 const peer=req.socket.remoteAddress||'unknown',forwarded=req.headers['x-real-ip'];
 return trustProxy&&['127.0.0.1','::1','::ffff:127.0.0.1'].includes(peer)&&typeof forwarded==='string'&&isIP(forwarded)?forwarded:peer;
}
