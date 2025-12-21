export const inviteUserEmailTemplate = (inviteLink: string) => `
<!DOCTYPE html>
<html>
<head>
    <title>You're Invited!</title>
</head>
<body>
    <p>Hi,</p>
    <p>You have been invited to join our platform.</p>
    <p>Click <a href="${inviteLink}">here</a> to accept the invite and set up your account.</p>
    <p>Thanks,</p>
    <p>The Team</p>
</body>
</html>
`;
