import fs from "fs";
import imageKit from "../configs/imageKit.js";
import Post from "../models/Post.js";
import User from "../models/User.js";
import Comment from "../models/Comment.js";
import Repost from "../models/Repost.js";

// Add Post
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

// Get Feed Posts

// Get Feed Posts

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

    const userIds = [
      userId,
      ...(user.connections || []),
      ...(user.following || []),
    ];

    // Get posts from followed users and connections
    let posts = await Post.find({
      user: { $in: userIds },
    })
      .populate("user")
      .lean();

    // If there are no posts, show public posts from other users
    if (posts.length === 0) {
      posts = await Post.find({
        user: { $ne: userId },
      })
        .populate("user")
        .sort({ createdAt: -1 })
        .limit(30)
        .lean();
    }

    // Get reposts made by users in the feed audience
    let reposts = await Repost.find({
      user: { $in: userIds },
    })
      .populate({
        path: "post",
        populate: { path: "user" },
      })
      .populate("user")
      .lean();

    // If there are no posts and no reposts, get recent public reposts
    if (posts.length === 0 && reposts.length === 0) {
      reposts = await Repost.find({
        user: { $ne: userId },
      })
        .populate({
          path: "post",
          populate: { path: "user" },
        })
        .populate("user")
        .sort({ createdAt: -1 })
        .limit(30)
        .lean();
    }

    // Get all unique post IDs
    const allPostIds = [
      ...new Set([
        ...posts.map((post) => post._id.toString()),
        ...reposts
          .filter((repost) => repost.post)
          .map((repost) => repost.post._id.toString()),
      ]),
    ];

    const objectIds = allPostIds.map((id) => new Post.base.Types.ObjectId(id));

    // Count comments
    const commentsCounts = await Comment.aggregate([
      { $match: { post: { $in: objectIds } } },
      { $group: { _id: "$post", count: { $sum: 1 } } },
    ]);

    // Count reposts
    const repostsCounts = await Repost.aggregate([
      { $match: { post: { $in: objectIds } } },
      { $group: { _id: "$post", count: { $sum: 1 } } },
    ]);

    const commentsMap = new Map(
      commentsCounts.map((item) => [item._id.toString(), item.count]),
    );

    const repostsMap = new Map(
      repostsCounts.map((item) => [item._id.toString(), item.count]),
    );

    // Check which posts the current user has reposted
    const myReposts = await Repost.find({
      user: userId,
      post: { $in: objectIds },
    })
      .select("post")
      .lean();

    const myRepostsSet = new Set(myReposts.map((item) => item.post.toString()));

    // Prepare original posts
    const feedPosts = posts.map((post) => ({
      ...post,
      is_repost: false,
      is_reposted_by_me: myRepostsSet.has(post._id.toString()),
      reposted_by: null,
      reposted_at: null,
      feed_item_id: `post_${post._id}`,
      comments_count: commentsMap.get(post._id.toString()) || 0,
      reposts_count: repostsMap.get(post._id.toString()) || 0,
    }));

    // Prepare repost items
    const feedReposts = reposts
      .filter((repost) => repost.post && repost.user)
      .map((repost) => ({
        ...repost.post,
        is_repost: true,
        is_reposted_by_me: myRepostsSet.has(repost.post._id.toString()),
        reposted_by: repost.user,
        reposted_at: repost.createdAt,
        repost_id: repost._id,
        feed_item_id: `repost_${repost._id}`,
        comments_count: commentsMap.get(repost.post._id.toString()) || 0,
        reposts_count: repostsMap.get(repost.post._id.toString()) || 0,
      }));

    // Combine and sort feed items
    const feed = [...feedPosts, ...feedReposts].sort(
      (a, b) =>
        new Date(b.reposted_at || b.createdAt) -
        new Date(a.reposted_at || a.createdAt),
    );

    return res.json({
      success: true,
      posts: feed,
    });
  } catch (error) {
    console.log("Get Feed Posts Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Like Post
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

// Add Comment
export const addComment = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { postId, content } = req.body;

    if (!postId || !content?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Post ID and comment content are required",
      });
    }

    const post = await Post.findById(postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    const comment = await Comment.create({
      post: postId,
      user: userId,
      content: content.trim(),
    });

    const populatedComment = await Comment.findById(comment._id).populate(
      "user",
    );

    return res.json({
      success: true,
      message: "Comment added successfully",
      comment: populatedComment,
    });
  } catch (error) {
    console.log("Add Comment Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get Post Comments
export const getPostComments = async (req, res) => {
  try {
    const { postId } = req.params;

    const post = await Post.findById(postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    const comments = await Comment.find({ post: postId })
      .populate("user")
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      comments,
    });
  } catch (error) {
    console.log("Get Comments Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Repost Post
export const repostPost = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { postId } = req.body;

    if (!postId) {
      return res.status(400).json({
        success: false,
        message: "Post ID is required",
      });
    }

    const post = await Post.findById(postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    const repost = await Repost.create({
      post: postId,
      user: userId,
    });

    return res.json({
      success: true,
      message: "Post reposted successfully",
      repost,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You already reposted this post",
      });
    }

    console.log("Repost Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Undo Repost
export const undoRepost = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { postId } = req.body;

    const repost = await Repost.findOneAndDelete({
      post: postId,
      user: userId,
    });

    if (!repost) {
      return res.status(404).json({
        success: false,
        message: "Repost not found",
      });
    }

    return res.json({
      success: true,
      message: "Repost removed successfully",
    });
  } catch (error) {
    console.log("Undo Repost Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get User Reposts
export const getUserReposts = async (req, res) => {
  try {
    const { userId } = req.params;
    const { userId: currentUserId } = req.auth();

    const reposts = await Repost.find({ user: userId })
      .populate("user")
      .populate({
        path: "post",
        populate: { path: "user" },
      })
      .sort({ createdAt: -1 })
      .lean();

    const validReposts = reposts.filter((repost) => repost.post && repost.user);

    const postIds = validReposts.map((repost) => repost.post._id);

    const [commentsCounts, repostsCounts, myReposts] = await Promise.all([
      Comment.aggregate([
        { $match: { post: { $in: postIds } } },
        { $group: { _id: "$post", count: { $sum: 1 } } },
      ]),
      Repost.aggregate([
        { $match: { post: { $in: postIds } } },
        { $group: { _id: "$post", count: { $sum: 1 } } },
      ]),
      Repost.find({
        user: currentUserId,
        post: { $in: postIds },
      })
        .select("post")
        .lean(),
    ]);

    const commentsMap = new Map(
      commentsCounts.map((item) => [item._id.toString(), item.count]),
    );

    const repostsMap = new Map(
      repostsCounts.map((item) => [item._id.toString(), item.count]),
    );

    const myRepostsSet = new Set(myReposts.map((item) => item.post.toString()));

    const posts = validReposts.map((repost) => {
      const post = repost.post;
      const postId = post._id.toString();

      return {
        ...post,
        is_repost: true,
        is_reposted_by_me: myRepostsSet.has(postId),
        reposted_by: repost.user,
        reposted_at: repost.createdAt,
        repost_id: repost._id,
        feed_item_id: `repost_${repost._id}`,
        comments_count: commentsMap.get(postId) || 0,
        reposts_count: repostsMap.get(postId) || 0,
      };
    });

    return res.json({ success: true, posts });
  } catch (error) {
    console.log("Get User Reposts Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
