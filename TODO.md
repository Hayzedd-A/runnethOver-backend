# TODO: Add Forgot Password Feature

- [x] Create models/OTP.js for storing reset tokens
- [x] Update package.json to add nodemailer dependency
- [x] Add POST /forgot-password endpoint in routes/auth.js
- [x] Add POST /reset-password endpoint in routes/auth.js
- [x] Run npm install to install new dependencies
- [ ] Test the forgot password flow (send email, verify token, reset password)
- [ ] Ensure environment variables for email service are set in .env
