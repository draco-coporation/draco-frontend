require('dotenv').config();
const bcrypt=require('bcryptjs');
const db=require('./db');
const [name,email,password]=process.argv.slice(2);
if(!name||!email||!password||password.length<12){console.error('Uso: npm run create-admin -- "Nome" email senha-com-pelo-menos-12-caracteres');process.exit(1);}
try{const hash=bcrypt.hashSync(password,12);const result=db.prepare("INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,'admin')").run(name,email.toLowerCase(),hash);console.log(`Administrador criado. ID: ${result.lastInsertRowid}`);}catch(e){console.error('Não foi possível criar administrador:',e.message);process.exit(1);}finally{db.close();}
