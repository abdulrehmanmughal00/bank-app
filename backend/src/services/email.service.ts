import getResendClient from "./mailer.service.js";

interface EmailOptions {
  to: string;
  subject: string;
  text: string;
}

const sendEmail = async ({
  to,
  subject,
  text,
}: EmailOptions): Promise<boolean> => {
  try {
    const emailFrom = process.env.EMAIL_FROM;

    if (!emailFrom) {
      throw new Error("EMAIL_FROM is not configured.");
    }

    const resend = getResendClient();

    const { data, error } = await resend.emails.send({
      from: emailFrom,
      to: [to],
      subject,
      text,
    });

    if (error) {
      console.error("Resend email error:", error);
      return false;
    }

    console.log("Email sent successfully:", data?.id);

    return true;
  } catch (error) {
    console.error("Email sending failed:", error);
    return false;
  }
};

export const sendWelcomeEmail = async (
  email: string,
  name: string,
): Promise<boolean> => {
  return sendEmail({
    to: email,
    subject: "Welcome to Bankly",
    text: `Hello ${name},

Welcome to Bankly!

Your account has been created successfully.

Thank you for joining us.`,
  });
};

export const sendLoginEmail = async (
  email: string,
  name: string,
): Promise<boolean> => {
  return sendEmail({
    to: email,
    subject: "New Login to Your Bankly",
    text: `Hello ${name},

You have successfully logged in to your Bankly.

If this wasn't you, please secure your account.`,
  });
};
