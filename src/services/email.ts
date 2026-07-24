import nodemailer  from "nodemailer";
import configs from "../config/config";

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    type: 'OAuth2',
    user: configs.GOOGLE_CLIENT_USER,
    clientId: configs.GOOGLE_CLIENT_ID,
    clientSecret: configs.GOOGLE_CLIENT_SECRET,
    refreshToken: configs.GOOGLE_REFRESH_TOKEN,
  },
});


transporter.verify((error, success) => {
  if (error) {
    console.error('Error connecting to email server:', error);
  } else {
    console.log('Email server is ready to send messages');
  }
});

export const sendEmail = async (to: any, subject: any, text: any, html: any) => {
  try {
    const info = await transporter.sendMail({
      from: `"VentaUI" <${configs.GOOGLE_CLIENT_USER}>`,
      to, 
      subject, 
      text, 
      html,
    });

    console.log('Message sent: %s', info.messageId);
    console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
  } catch (error) {
    console.error('Error sending email:', error);
  }
};


export default transporter;