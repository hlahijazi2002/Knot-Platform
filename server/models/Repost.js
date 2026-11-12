import mongoose from "mongoose";

const repostSchema = new mongoose.Schema(
  {
    post: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
      required: true,
    },
    user: {
      type: String,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true },
);

repostSchema.index({ post: 1, user: 1 }, { unique: true });

const Repost = mongoose.model("Repost", repostSchema);

export default Repost;
