import fs from "fs";
import imageKit from "../configs/imageKit.js";
import Post from "../models/Post.js";
import User from "../models/User.js";

export const addPost = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { content, post_type } = req.body;

    let image_urls = [];

    if (req.files && req.files.length > 0) {
      image_urls = await Promise.all(
        req.files.map(async (image) => {
          const fileBuffer = fs.readFileSync(image.path);

          const response = await imageKit.upload({
            file: fileBuffer,
            fileName: image.originalname,
            folder: "posts",
          });

          fs.unlink(image.path, (error) => {
            if (error) console.log("File cleanup error:", error);
          });

          return imageKit.url({
            path: response.filePath,
            transformation: [
              { quality: "auto" },
              { format: "webp" },
              { width: "1200" },
            ],
          });
        }),
      );
    }

    await Post.create({
      user: userId,
      content,
      image_urls,
      post_type,
    });

    return res.json({
      success: true,
      message: "Post Created successfully",
    });
  } catch (error) {
    console.log("Add Post Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//Get post

export const getFeedPosts = async (req, res) => {
  try {
    const { userId } = req.auth();

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const userIds = [userId, ...user.connections, ...user.following];

    const posts = await Post.find({
      user: { $in: userIds },
    })
      .populate("user")
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      posts,
    });
  } catch (error) {
    console.log("Get Feed Posts Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Like post

export const likePost = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { postId } = req.body;

    const post = await Post.findById(postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    if (!Array.isArray(post.likes_count)) {
      post.likes_count = [];
    }

    const alreadyLiked = post.likes_count.includes(userId);

    if (alreadyLiked) {
      post.likes_count = post.likes_count.filter((id) => id !== userId);
    } else {
      post.likes_count.push(userId);
    }

    await post.save();

    return res.json({
      success: true,
      message: alreadyLiked
        ? "Post unliked successfully"
        : "Post liked successfully",
      isLiked: !alreadyLiked,
    });
  } catch (error) {
    console.log("Like Post Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
