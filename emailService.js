import dotenv from "dotenv";
dotenv.config();
import nodemailer from 'nodemailer';
// Create a transporter object using SMTP transport
const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false, // use STARTTLS (upgrade connection to TLS after connecting)
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

console.log(process.env.SMTP_USER);
console.log(process.env.SMTP_PASS ? "Password loaded" : "Password missing");

function sendMail(to, subject, text) {

    transporter.verify((error, success) => {
  if (error) {
    console.error(error);
  } else {
    console.log("SMTP server is ready");
  }
});
transporter.sendMail({
    from: process.env.SMTP_USER,
    to: to,
    subject: subject,
    text: text
}).then(info => {
    console.log("Email sent: " + info.response);
}).catch(error => {
    console.error("Error sending email: " + error);
})
};

sendMail("245123737017@mvsrec.edu.in", "Test Email", "This is a test email from Pharmashield.");

export { sendMail };