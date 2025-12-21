import { EmailTemplateType } from 'src/constants/enums/system.enums';

export const emailTemplateList = [
  {
    template_type: EmailTemplateType.INVITE_SEND,
    subject: 'Welcome to {{ CLIENT_NAME }} - Set Up Your Account',
    body: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Account Invitation</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; margin: 0; padding: 0; background-color: #f4f4f4; }
          .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
          .header { background-color: #2c3e50; color: white; padding: 20px; border-radius: 8px 8px 0 0; text-align: center; }
          .content { padding: 30px 20px; }
          .cta-button { background-color: #3498db; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 20px 0; }
          .footer { background-color: #ecf0f1; padding: 20px; border-radius: 0 0 8px 8px; text-align: center; font-size: 12px; color: #7f8c8d; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Welcome to {{ CLIENT_NAME }}</h1>
            <p>Fraud Case Management System</p>
          </div>
          <div class="content">
            <p>Dear {{ RECIPIENT_NAME }},</p>
            <p>You have been invited to join the {{ CLIENT_NAME }} fraud case management platform. Our system helps organizations efficiently detect, investigate, and resolve fraud cases with advanced analytics and workflow management.</p>
            <p>To get started, please click the button below to set up your account:</p>
            <a href="{{ URL }}" class="cta-button">Set Up Account</a>
            <p>If the button doesn't work, copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #3498db;">{{ URL }}</p>
            <p>This invitation will expire in 24 hours for security reasons.</p>
            <p>If you have any questions, please contact your system administrator.</p>
          </div>
          <div class="footer">
            <p>© {{ CLIENT_NAME }} Fraud Management System | Secure • Efficient • Reliable</p>
          </div>
        </div>
      </body>
      </html>
    `,
    placeholders: ['CLIENT_NAME', 'RECIPIENT_NAME', 'URL'],
    is_active: true,
  },
  {
    template_type: EmailTemplateType.INVITE_RESEND,
    subject: 'Reminder: Complete Your Account Setup - {{ CLIENT_NAME }}',
    body: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Account Setup Reminder</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; margin: 0; padding: 0; background-color: #f4f4f4; }
          .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
          .header { background-color: #e67e22; color: white; padding: 20px; border-radius: 8px 8px 0 0; text-align: center; }
          .content { padding: 30px 20px; }
          .cta-button { background-color: #e67e22; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 20px 0; }
          .footer { background-color: #ecf0f1; padding: 20px; border-radius: 0 0 8px 8px; text-align: center; font-size: 12px; color: #7f8c8d; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Account Setup Reminder</h1>
            <p>{{ CLIENT_NAME }} - Fraud Case Management</p>
          </div>
          <div class="content">
            <p>Dear User,</p>
            <p>This is a friendly reminder that your account setup for {{ CLIENT_NAME }} is still pending.</p>
            <p>Complete your registration to access our fraud case management platform and start contributing to fraud prevention efforts.</p>
            <a href="{{ URL }}" class="cta-button">Complete Setup</a>
            <p>If you're experiencing any issues, please contact your system administrator.</p>
          </div>
          <div class="footer">
            <p>© {{ CLIENT_NAME }} Fraud Management System | Secure • Efficient • Reliable</p>
          </div>
        </div>
      </body>
      </html>
    `,
    placeholders: ['CLIENT_NAME', 'URL'],
    is_active: true,
  },
  {
    template_type: EmailTemplateType.PASSWORD_RESET,
    subject: 'Password Reset Request - {{ CLIENT_NAME }}',
    body: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Password Reset</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; margin: 0; padding: 0; background-color: #f4f4f4; }
          .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
          .header { background-color: #e74c3c; color: white; padding: 20px; border-radius: 8px 8px 0 0; text-align: center; }
          .content { padding: 30px 20px; }
          .cta-button { background-color: #e74c3c; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 20px 0; }
          .security-note { background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0; }
          .footer { background-color: #ecf0f1; padding: 20px; border-radius: 0 0 8px 8px; text-align: center; font-size: 12px; color: #7f8c8d; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Password Reset Request</h1>
            <p>{{ CLIENT_NAME }} Security</p>
          </div>
          <div class="content">
            <p>Dear User,</p>
            <p>We received a request to reset the password for your {{ CLIENT_NAME }} account.</p>
            <p>Click the button below to reset your password:</p>
            <a href="{{ URL }}" class="cta-button">Reset Password</a>
            <div class="security-note">
              <strong>Security Notice:</strong>
              <ul>
                <li>This link will expire in 24 hours for security reasons</li>
                <li>If you didn't request this reset, please ignore this email</li>
                <li>Never share your password with anyone</li>
              </ul>
            </div>
            <p>If you continue to have issues, please contact your system administrator.</p>
          </div>
          <div class="footer">
            <p>© {{ CLIENT_NAME }} Fraud Management System | Secure • Efficient • Reliable</p>
          </div>
        </div>
      </body>
      </html>
    `,
    placeholders: ['CLIENT_NAME', 'URL'],
    is_active: true,
  },
  {
    template_type: EmailTemplateType.PASSWORD_CHANGED,
    subject: 'Password Successfully Changed - {{ CLIENT_NAME }}',
    body: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Password Changed</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; margin: 0; padding: 0; background-color: #f4f4f4; }
          .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
          .header { background-color: #27ae60; color: white; padding: 20px; border-radius: 8px 8px 0 0; text-align: center; }
          .content { padding: 30px 20px; }
          .security-note { background-color: #d4edda; border: 1px solid #c3e6cb; padding: 15px; border-radius: 5px; margin: 20px 0; }
          .footer { background-color: #ecf0f1; padding: 20px; border-radius: 0 0 8px 8px; text-align: center; font-size: 12px; color: #7f8c8d; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Password Successfully Changed</h1>
            <p>{{ CLIENT_NAME }} Security Confirmation</p>
          </div>
          <div class="content">
            <p>Dear {{ RECIPIENT_NAME }},</p>
            <p>Your password has been successfully changed for your {{ CLIENT_NAME }} account.</p>
            <div class="security-note">
              <strong>Security Confirmation:</strong>
              <ul>
                <li>Password changed successfully</li>
                <li>Your account is now secure with the new password</li>
                <li>All active sessions have been terminated</li>
              </ul>
            </div>
            <p>If you did not make this change, please contact your system administrator immediately.</p>
            <p>For security reasons, we recommend using strong, unique passwords.</p>
          </div>
          <div class="footer">
            <p>© {{ CLIENT_NAME }} Fraud Management System | Secure • Efficient • Reliable</p>
          </div>
        </div>
      </body>
      </html>
    `,
    placeholders: ['CLIENT_NAME', 'RECIPIENT_NAME'],
    is_active: true,
  },
];
