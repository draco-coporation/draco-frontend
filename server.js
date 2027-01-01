require('dotenv').config();
if(!process.env.JWT_SECRET||process.env.JWT_SECRET.length<32){console.error('Configure JWT_SECRET com pelo menos 32 caracteres no arquivo .env');process.exit(1);}
const app=require('./app');const port=Number(process.env.PORT||3000);app.listen(port,()=>console.log(`Compra Inteligente API ativa em http://localhost:${port}`));
