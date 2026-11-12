import express from "express";
import { upload } from "../configs/multer.js";
import { protect } from "../middlewares/auth.js";
import {
  addPost,
  getFeedPosts,
  likePost,
  addComment,
  getPostComments,
  repostPost,
  undoRepost,
  getUserReposts,
} from "../controllers/postController.js";

const postRouter = express.Router();

postRouter.post("/add", upload.array("image", 4), protect, addPost);
postRouter.get("/feed", protect, getFeedPosts);
postRouter.post("/like", protect, likePost);

postRouter.post("/comment/add", protect, addComment);
postRouter.get("/comments/:postId", protect, getPostComments);

postRouter.post("/repost", protect, repostPost);
postRouter.post("/repost/undo", protect, undoRepost);
postRouter.get("/reposts/:userId", protect, getUserReposts);

export default postRouter;
