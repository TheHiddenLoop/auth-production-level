

export const generateOtp =():string => {
    return Math.floor(100000+Math.random()*900000).toString();
}


export function getOtpHtml(otp:string) {
    return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>OTP Verification</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f7f6;">
        <table role="presentation" style="width: 100%; border-collapse: collapse; background-color: #f4f7f6; padding: 40px 0;">
            <tr>
                <td align="center">
                    <table role="presentation" style="width: 100%; max-width: 480px; border-collapse: collapse; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05); overflow: hidden;">
                        
                        <!-- Header -->
                        <tr>
                            <td style="padding: 32px 40px 20px 40px; text-align: center; background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);">
                                <h1 style="color: #ffffff; font-size: 24px; margin: 0; font-weight: 600; letter-spacing: 0.5px;">Verification Code</h1>
                            </td>
                        </tr>

                        <!-- Body Content -->
                        <tr>
                            <td style="padding: 32px 40px 20px 40px; text-align: left;">
                                <p style="color: #4b5563; font-size: 15px; line-height: 1.5; margin: 0 0 16px 0;">Hello,</p>
                                <p style="color: #4b5563; font-size: 15px; line-height: 1.5; margin: 0 0 24px 0;">Please use the verification code below to complete your authentication process. This code is valid for <strong>10 minutes</strong>.</p>
                                
                                <!-- OTP Box -->
                                <table role="presentation" style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
                                    <tr>
                                        <td align="center" style="background-color: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 8px; padding: 16px;">
                                            <span style="font-size: 32px; font-weight: 700; letter-spacing: 6px; color: #1e293b;">${otp}</span>
                                        </td>
                                    </tr>
                                </table>

                                <p style="color: #9ca3af; font-size: 13px; line-height: 1.4; margin: 0;">If you didn't request this, please ignore this email or contact support if you have concerns.</p>
                            </td>
                        </tr>

                        <!-- Footer -->
                        <tr>
                            <td style="padding: 20px 40px 32px 40px; text-align: center; border-top: 1px solid #f1f5f9;">
                                <p style="color: #9ca3af; font-size: 12px; margin: 0;">&copy; ${new Date().getFullYear()} Your App Name. All rights reserved.</p>
                            </td>
                        </tr>

                    </table>
                </td>
            </tr>
        </table>
    </body>
    </html>
    `;
}