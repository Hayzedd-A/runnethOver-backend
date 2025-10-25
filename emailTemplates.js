const resetPasswordTemplate = (resetUrl) => {
  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reset Your Password - Runneth Over</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f5;">
    <table role="presentation" style="width: 100%; border-collapse: collapse; background-color: #f5f5f5;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <table role="presentation" style="max-width: 600px; width: 100%; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); overflow: hidden;">
                    
                    <!-- Header -->
                    <tr>
                        <td style="background-color: #c2612d; padding: 40px 30px; text-align: center;">
                            <h1 style="margin: 0; color: #ffffff; font-size: 32px; font-weight: 700; letter-spacing: -0.5px;">
                                Runneth Over
                            </h1>
                            <p style="margin: 10px 0 0 0; color: rgba(255, 255, 255, 0.9); font-size: 14px; font-weight: 400;">
                                Your Personal Fashion Assistant
                            </p>
                        </td>
                    </tr>

                    <!-- Main Content -->
                    <tr>
                        <td style="padding: 40px 30px;">
                            <!-- Heading -->
                            <h2 style="margin: 0 0 20px 0; color: #1a1a1a; font-size: 28px; font-weight: 700; text-align: center; line-height: 1.3;">
                                Reset Your Password
                            </h2>

                            <!-- Message -->
                            <p style="margin: 0 0 30px 0; color: #4a5568; font-size: 16px; line-height: 1.6; text-align: center;">
                                We received a request to reset your password. Click the button below to create a new password for your account.
                            </p>

                            <!-- CTA Button -->
                            <div style="text-align: center; margin: 40px 0;">
                                <a href="${resetUrl}" style="display: inline-block; background: #c2612d; color: #ffffff; text-decoration: none; padding: 16px 40px; border-radius: 8px; font-size: 16px; font-weight: 600; box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4); transition: transform 0.2s;">
                                    Reset My Password
                                </a>
                            </div>

                            <!-- Alternative Link -->
                            <p style="margin: 30px 0 0 0; color: #718096; font-size: 14px; line-height: 1.6; text-align: center;">
                                Or copy and paste this link into your browser:
                            </p>
                            <p style="margin: 10px 0 0 0; padding: 15px; background-color: #f7fafc; border-radius: 6px; word-break: break-all; font-size: 13px; color: #4a5568; text-align: center; border: 1px solid #e2e8f0;">
                                ${resetUrl}
                            </p>

                            <!-- Security Notice -->
                            <div style="margin-top: 40px; padding: 20px; background-color: #fff5f5; border-left: 4px solid #f56565; border-radius: 6px;">
                                <p style="margin: 0; color: #c53030; font-size: 14px; font-weight: 600;">
                                    ⚠️ Important Security Information
                                </p>
                                <ul style="margin: 10px 0 0 0; padding-left: 20px; color: #742a2a; font-size: 13px; line-height: 1.6;">
                                    <li>This link will expire in <strong>15 minutes</strong></li>
                                    <li>If you didn't request this reset, please ignore this email</li>
                                    <li>Never share this link with anyone</li>
                                    <li>For security, we recommend using a strong, unique password</li>
                                </ul>
                            </div>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #f7fafc; padding: 40px 30px; border-top: 1px solid #e2e8f0;">
                            <!-- About Section -->
                            <div style="margin-bottom: 30px; padding-bottom: 30px; border-bottom: 1px solid #e2e8f0;">
                                <h3 style="margin: 0 0 15px 0; color: #2d3748; font-size: 18px; font-weight: 600;">
                                    About Runneth Over
                                </h3>
                                <p style="margin: 0; color: #4a5568; font-size: 14px; line-height: 1.6;">
                                    We're breaking down the barriers between desire and purchase. Using AI-powered visual search and real-time price tracking, Runneth Over connects you to thousands of brands worldwide—from everyday favorites to luxury finds. Your style deserves more than endless searching.
                                </p>
                            </div>

                            <!-- Mission Statement -->
                            <div style="margin-bottom: 30px; padding: 20px; background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%); border-radius: 8px;">
                                <p style="margin: 0; color: #2d3748; font-size: 13px; line-height: 1.6; text-align: center; font-style: italic;">
                                    "Empowering you to shop smarter, more sustainably, and with confidence. Because your next favorite find is just a click away."
                                </p>
                            </div>

                            <!-- Social Links -->
                            <div style="text-align: center; margin-bottom: 25px;">
                                <p style="margin: 0 0 15px 0; color: #718096; font-size: 13px;">
                                    Connect with us:
                                </p>
                                <a href="https://www.instagram.com/runnethover.io/" style="display: inline-block; margin: 0 8px; text-decoration: none;">
                                    <img src="https://cdn-icons-png.flaticon.com/512/2111/2111463.png" alt="Instagram" style="width: 28px; height: 28px;">
                                </a>
                                <a href="https://www.tiktok.com/@runnethover.io" style="display: inline-block; margin: 0 8px; text-decoration: none;">
                                    <img src="https://cdn-icons-png.flaticon.com/512/3046/3046121.png" alt="Tiktok" style="width: 28px; height: 28px;">
                                </a>
                                <a href="https://www.linkedin.com/company/runnethover/" style="display: inline-block; margin: 0 8px; text-decoration: none;">
                                    <img src="https://cdn-icons-png.flaticon.com/512/145/145807.png" alt="LinkedIn" style="width: 28px; height: 28px;">
                                </a>
                            </div>

                            <!-- Support Links -->
                            <div style="text-align: center; margin-bottom: 20px;">
                                <a href="#" style="color: #667eea; text-decoration: none; font-size: 13px; margin: 0 10px;">Help Center</a>
                                <span style="color: #cbd5e0;">|</span>
                                <a href="#" style="color: #667eea; text-decoration: none; font-size: 13px; margin: 0 10px;">Contact Support</a>
                                <span style="color: #cbd5e0;">|</span>
                                <a href="#" style="color: #667eea; text-decoration: none; font-size: 13px; margin: 0 10px;">Privacy Policy</a>
                            </div>

                            <!-- Copyright -->
                            <p style="margin: 20px 0 0 0; color: #a0aec0; font-size: 12px; text-align: center; line-height: 1.5;">
                                © full_year Runneth Over. All rights reserved.<br>
                                Your Personal Fashion Assistant<br>
                                <a href="#" style="color: #667eea; text-decoration: none;">Unsubscribe</a> | 
                                <a href="#" style="color: #667eea; text-decoration: none;">Update Preferences</a>
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;
  return htmlContent
    .replaceAll("full_year", new Date().getFullYear())
};

module.exports = {
  resetPasswordTemplate
};