function assess(data) {
 const risks=[]; const add=(points,message)=>risks.push({points,message});
 if(data.protocol==='http:' && !['localhost','127.0.0.1'].includes(data.host)) add(25,'Connection is not encrypted (HTTP).');
 if(data.formCrossOrigin) add(20,'A form submits to a different origin; verify the recipient.');
 if(data.fields.some(f=>/\b(otp|one.time password|cvv|security code|upi pin|atm pin|recovery phrase|seed phrase)\b/i.test(f.label))) add(35,'The form requests a highly sensitive code or secret. Never share these with an unverified party.');
 if(data.fields.some(f=>/\b(aadhaar|aadhar|passport|bank account|account number|pan number|social security)\b/i.test(f.label))) add(15,'Identity or financial information requested. Verify why it is needed.');
 if(/\b(processing fee|registration fee|pay now|refundable fee|advance payment)\b/i.test(data.signals)) add(20,'An upfront payment or fee is mentioned. Confirm through an official source.');
 if(/\b(act now|limited time|guaranteed|urgent|last chance|immediately)\b/i.test(data.signals)) add(15,'Urgency or guarantee language detected. Avoid rushing.');
 if(/(?:^|\.)xn--/.test(data.host)) add(15,'Internationalized domain: verify spelling and identity.');
 const score=Math.min(100,risks.reduce((a,r)=>a+r.points,0));
 return {score,level:score>=50?'High concern':score>=20?'Review carefully':'Few signals found',risks};
}
function classify(f){const s=f.label.toLowerCase(); if(/password|passcode|otp|pin|bank|card|aadhaar|aadhar|passport|pan number|security|secret|payment|account|confirm/.test(s))return null; if(/^(given|first) name$/.test(s))return 'first'; if(/^(last|family|sur) ?name$/.test(s))return 'last'; if(/^(full name|name|your name)$/.test(s)||f.autocomplete==='name')return 'name'; if(/^(email|e-mail)( address)?$/.test(s)||f.type==='email')return 'email'; if(/^(phone|mobile|contact)( number)?$/.test(s)||f.type==='tel')return 'phone'; if(/^(city|town)$/.test(s))return 'city'; return null;}
if(typeof module!=='undefined')module.exports={assess,classify};
