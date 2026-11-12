import fs from "fs";
import imagekit from "../configs/imageKit.js";
import Message from "../models/Message.js";
import { io } from "../configs/socket.js";

// Send Message
export const sendMessage = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { to_user_id, text } = req.body;
    const image = req.file;

    let media_url = "";
    const message_type = image ? "image" : "text";

    if (image) {
      const fileBuffer = fs.readFileSync(image.path);

      const uploadResponse = await imagekit.upload({
        file: fileBuffer,
        fileName: image.originalname,
      });

      if (uploadResponse && uploadResponse.filePath) {
        media_url = imagekit.url({
          path: uploadResponse.filePath,
          transformation: [
            { quality: "auto" },
            { format: "webp" },
            { width: "1200" },
          ],
        });
      }

      fs.unlinkSync(image.path);
    }

    const message = await Message.create({
      from_user_id: userId,
      to_user_id,
      text,
      message_type,
      media_url,
    });

    // Get message with sender data
    const messageWithUserData = await Message.findById(message._id).populate(
      "from_user_id",
    );

    // Emit real-time message to recipient
    io.to(to_user_id).emit("newMessage", messageWithUserData);

    res.json({
      success: true,
      message: messageWithUserData,
    });
  } catch (error) {
    console.log(error);
    res.json({
      success: false,
      message: error.message,
    });
  }
};

// Get Chat Messages
export const getChatMessages = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { to_user_id } = req.body;

    const messages = await Message.find({
      $or: [
        { from_user_id: userId, to_user_id },
        { from_user_id: to_user_id, to_user_id: userId },
      ],
    }).sort({ createdAt: -1 });

    await Message.updateMany(
      { from_user_id: to_user_id, to_user_id: userId },
      { seen: true },
    );

    res.json({
      success: true,
      messages,
    });
  } catch (error) {
    console.log(error);
    res.json({
      success: false,
      message: error.message,
    });
  }
};

// Get User Recent Messages
export const getUserRecentMessages = async (req, res) => {
  try {
    const { userId } = req.auth();

    const messages = await Message.find({
      $or: [{ from_user_id: userId }, { to_user_id: userId }],
    })
      .populate("from_user_id to_user_id")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      messages,
    });
  } catch (error) {
    console.log(error);
    res.json({
      success: false,
      message: error.message,
    });
  }
};
