import { Inngest } from "inngest";
import User from "../models/User.js";
import sendEmail from "../configs/nodeMailer.js";
import Connection from "../models/Connections.js";
import Message from "../models/Message.js";
import Story from "../models/Story.js";

export const inngest = new Inngest({ id: "my-app" });

// Create user
const syncUserCreation = inngest.createFunction(
  {
    id: "sync-user-from-clerk",
    event: "clerk/user.created",
  },
  async ({ event }) => {
    const { id, first_name, last_name, email_addresses, image_url } =
      event.data;

    const email = email_addresses?.[0]?.email_address;

    if (!email) {
      throw new Error("User email is missing");
    }

    let username = email.split("@")[0];
    const existingUser = await User.findOne({ username });

    if (existingUser) {
      username += Math.floor(Math.random() * 10000);
    }

    const userData = {
      _id: id,
      username,
      email,
      full_name: [first_name, last_name].filter(Boolean).join(" "),
      profile_picture: image_url,
    };

    await User.create(userData);
  },
);

// Update user
const syncUserUpdation = inngest.createFunction(
  {
    id: "update-user-from-clerk",
    event: "clerk/user.updated",
  },
  async ({ event }) => {
    const { id, first_name, last_name, email_addresses, image_url } =
      event.data;

    const email = email_addresses?.[0]?.email_address;

    const updatedUserData = {
      ...(email && { email }),
      full_name: [first_name, last_name].filter(Boolean).join(" "),
      profile_picture: image_url,
    };

    await User.findByIdAndUpdate(id, updatedUserData);
  },
);

// Delete user
const syncUserDeletion = inngest.createFunction(
  {
    id: "delete-user-from-clerk",
    event: "clerk/user.deleted",
  },
  async ({ event }) => {
    const { id } = event.data;
    await User.findByIdAndDelete(id);
  },
);

//ingest fun to send reminder whan a new connection request is added

const sendNewConnectionRequestReminder = inngest.createFunction(
  {
    id: "send-new-connection-request-reminder",
    event: "app/connection-request",
  },
  async ({ event, step }) => {
    const { connectionId } = event.data;
    await step.run("send-conection-request-mail", async () => {
      const connection = await Connection.findById(connectionId).populate(
        "from_user_id to_user_id",
      );
      const subject = `New Connection Request`;
      const body = `<div style="font-family:Arial, sans-serif; padding:20px;">
    <h2>Hi ${connection.to_user_id.full_name},</h2>
    <p>You have a new connection request from ${connection.from_user_id.full_name}
    (@${connection.from_user_id.username})</p>
    <p>Click <a href="${process.env.FRONTEND_URL}/connections" style="color:#10b981;">here</a>
    to accept or reject the request</p>
    <br/>
    <p>Thanks, <br/>Knot - Stay Connected</p>
</div>`;

      await sendEmail({
        to: connection.to_user_id.email,
        subject,
        body,
      });
    });

    const in24Hours = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await step.sleepUntil("wait-for-24-hours", in24Hours);
    await step.run("send_connection_request_reminder", async () => {
      const connection = await Connection.findById(connectionId).populate(
        "from_user_id to_user_id",
      );

      if (connection.status === "accepted") {
        return {
          message: "Already accepted",
        };
      }

      const subject = `New Connection Request `;

      const body = `<div style="font-family:Arial, sans-serif; padding:20px;">
    <h2>Hi ${connection.to_user_id.full_name},</h2>
    <p>You have a new connection request from ${connection.from_user_id.full_name}
    (@${connection.from_user_id.username})</p>
    <p>Click <a href="${process.env.FRONTEND_URL}/connections" style="color:#10b981;">here</a>
    to accept or reject the request</p>
    <br/>
    <p>Thanks, <br/>Knot - Stay Connected</p>
</div>`;

      await sendEmail({
        to: connection.to_user_id.email,
        subject,
        body,
      });
      return { message: "Reminder sent" };
    });
  },
);

// Delete story
const deleteStory = inngest.createFunction(
  {
    id: "story-delete",
    event: "app/story-delete",
  },
  async ({ event, step }) => {
    const { storyId } = event.data;
    const in24Hours = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await step.sleepUntil("wait-for-24-hours", in24Hours);
    await step.run("delete-story", async () => {
      await Story.findByIdAndDelete(storyId);
      return { message: "Story deleted." };
    });
  },
);

const sendNotificationOfUnseenMessages = inngest.createFunction(
  {
    id: "send-unseen-messages-notification",
    cron: "TZ=America/New_York 0 9 * * *",
  },
  async ({ step }) => {
    const messages = await Message.find({ seen: false }).populate("to_user_id");
    const unseenCount = {};

    messages.forEach((message) => {
      if (!message.to_user_id) return;
      const userId = message.to_user_id._id.toString();
      unseenCount[userId] = (unseenCount[userId] || 0) + 1;
    });

    for (const userId in unseenCount) {
      const user = await User.findById(userId);
      if (!user) continue;

      const subject = `You have ${unseenCount[userId]} unseen messages`;
      const body = `
      <div style="font-family:Arial , sans-serif;padding:20px;">
      <h2>Hi ${user.full_name},</h2>
      <p>You have ${unseenCount[userId]} unseen messages</p>
      <p>Click <a href="${process.env.FRONTEND_URL}/messages" style="color:#10b981;">here</a> to view them</p>
      <br/>
      <p>Thanks , <br /> Knot - Stay Connected </p>
      </div>
      `;

      await sendEmail({
        to: user.email,
        subject,
        body,
      });
    }
    return { message: "Notification sent." };
  },
);

export const functions = [
  syncUserCreation,
  syncUserUpdation,
  syncUserDeletion,
  sendNewConnectionRequestReminder,
  deleteStory,
  sendNotificationOfUnseenMessages,
];
