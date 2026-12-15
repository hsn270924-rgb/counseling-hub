import nodemailer from "nodemailer";

let transporter;

export const initializeEmailService = async () => {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),          // Convert to number
      secure: process.env.SMTP_SECURE === "true",   // Convert to boolean
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      requireTLS: true,
    });
  
    await transporter.verify();
    console.log("SMTP initialized");
  };

export const sendEmail = async ({ to, subject, html }) => {
  if (!transporter) {
    throw new Error("Email service has not been initialized");
  }

  const info = await transporter.sendMail({
    from: '"My Application" <no-reply@gmail.com>',
    to,
    subject,
    html,
  });

  console.log("Email sent:", info.messageId);

  return info;
};