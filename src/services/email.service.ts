import Mailgun from "mailgun.js";
import formData from "form-data";

class EmailService {
  private mgClient: ReturnType<Mailgun["client"]>;
  private domain: string;
  private emailAttempts: Map<string, { count: number; resetAt: number }> =
    new Map();
  private readonly MAX_EMAILS = 5;
  private readonly TIME_WINDOW = 60 * 60 * 1000;

  constructor() {
    const mailgun = new Mailgun(formData);

    this.domain = process.env["MAILGUN_DOMAIN"]!;

    this.mgClient = mailgun.client({
      username: "api",
      key: process.env["MAILGUN_API_KEY"]!,
      url: process.env["MAILGUN_API_URL"] || "https://api.mailgun.net",
    });
  }

  private checkRateLimit(email: string): boolean {
    const now = Date.now();
    const record = this.emailAttempts.get(email);

    if (!record || now > record.resetAt) {
      // Reset or create new record
      this.emailAttempts.set(email, {
        count: 1,
        resetAt: now + this.TIME_WINDOW,
      });
      return true;
    }

    if (record.count >= this.MAX_EMAILS) {
      return false; // Rate limit exceeded
    }

    record.count++;
    return true;
  }

  /**
   * Generic Mailgun template sender
   */
  private async sendTemplateEmail(
    to: string,
    subject: string,
    template: string,
    variables: Record<string, any>
  ) {
    try {
      const data = await this.mgClient.messages.create(this.domain, {
        from: process.env["MAILGUN_EMAIL_FROM"]!,
        to,
        subject,
        template,
        "h:X-Mailgun-Variables": JSON.stringify(variables),
      });
      console.log(data);
    } catch (error) {
      console.error(error);
    }
  }

  /**
   * Sends the email verification email using a Mailgun template.
   */
  async sendVerificationEmail(
    email: string,
    firstName: string,
    verifyToken: string
  ) {
    if (!this.checkRateLimit(email)) {
      throw new Error("Rate limit exceeded. Please try again later.");
    }
    const frontendUrl = process.env["FRONTEND_URL"]!;
    const verificationUrl = `${frontendUrl}/profile?state=verify&token=${verifyToken}`;

    this.sendTemplateEmail(
      email,
      "Verify Your Email - ANAQA",
      "verification email new",
      {
        firstname: firstName,
        verification_link: verificationUrl,
      }
    );
  }

  /**
   * Sends the password reset email using a Mailgun template.
   */
  async sendPasswordResetEmail(email: string, resetToken: string) {
    if (!this.checkRateLimit(email)) {
      throw new Error("Rate limit exceeded. Please try again later.");
    }
    const frontendUrl = process.env["FRONTEND_URL"]!;
    const resetUrl = `${frontendUrl}/profile?state=reset&token=${resetToken}`;

    this.sendTemplateEmail(
      email,
      "Reset Your Password - ANAQA",
      "forgot password new",
      {
        reset_password_link: resetUrl,
      }
    );
  }

  /**
   * Sends the booking cancellation email using a Mailgun template.
   */
  async sendBookingCancellation(
    email: string,
    client_name: string,
    appointment_date: string,
    appointment_time: string,
    reschedule_link: string,
    salon_name: string,
    service_name: string
  ) {
    if (!this.checkRateLimit(email)) {
      throw new Error("Rate limit exceeded. Please try again later.");
    }
    this.sendTemplateEmail(
      email,
      `Confirmed: Your Appointment at ${salon_name} is Canceled`,
      "booking cancelled",
      {
        client_name,
        appointment_date,
        appointment_time,
        reschedule_link,
        salon_name,
        service_name,
      }
    );
  }
}

export default new EmailService();
