import fs from "fs";
import imageKit from "../configs/imageKit.js";
import Story from "../models/Story.js";
import User from "../models/User.js";
import { inngest } from "../inggest/index.js";

// Create User Story

export const addUserStory = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { content, media_type, background_color } = req.body;

    // Define media before using it
    let media = req.file;

    if (media_type === "image" || media_type === "video") {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Media file is required",
        });
      }

      const fileBuffer = fs.readFileSync(req.file.path);

      const response = await imageKit.upload({
        file: fileBuffer,
        fileName: req.file.originalname,
      });

      media = [response.url];

      fs.unlink(req.file.path, (error) => {
        if (error) console.log(error);
      });
    }

    const story = await Story.create({
      user: userId,
      content,
      media,
      media_type,
      background_color,
    });

    await inngest.send({
      name: "app/story.delete",
      data: { storyId: story._id },
    });

    return res.json({
      success: true,
      message: "Story created successfully",
    });
  } catch (error) {
    console.log("Add Story Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get User Stories
export const getStories = async (req, res) => {
  try {
    const { userId } = req.auth();

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const userIds = [
      userId,
      ...(user.connections || []),
      ...(user.following || []),
    ];

    const stories = await Story.find({
      user: { $in: userIds },
    })
      .populate("user")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      stories,
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
