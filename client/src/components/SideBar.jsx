import { Link, useNavigate } from "react-router-dom";
import { assets } from "../assets/assets";
import { CirclePlus, LogOut } from "lucide-react";
import { UserButton, useClerk } from "@clerk/clerk-react";
import MenuItems from "./MenuItems";
import { useSelector } from "react-redux";

const SideBar = ({ sideBarOpen, setSideBarOpen }) => {
  const navigate = useNavigate();
  const user = useSelector((state) => state.user.value);
  const { signOut } = useClerk();
  return (
    <div
      className={`w-60 xl:w-72 bg-white border-r border-gray-200 flex flex-col justify-between items-center 
    max-sm:fixed top-0 bottom-0 z-50 ${sideBarOpen ? "translate-x-0" : "-translate-x-full"} sm:static sm:translate-x-0 transition-all duration-300 ease-in-out`}
    >
      <div className="w-full">
        <img
          src={assets.logo}
          alt=""
          className="w-26 ml-7 my-2 cursor-pointer"
          onClick={() => navigate("/")}
        />
        <hr className="border-gray-300 mb-8" />
        <MenuItems setSideBarOpen={setSideBarOpen} />
        <Link
          to="/create-post"
          className="flex items-center justify-center gap-2 py-2.5 mt-6 mx-6 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-700 hover:to-purple-800 active:scale-95 transition text-white cursor-pointer"
        >
          <CirclePlus className="w-5 h-5 " />
          Create Post
        </Link>
      </div>
      <div className="w-full border-t border-grey-200 p-4 px-7 flex items-center justify-between">
        <UserButton />
        <div>
          <h1 className="text-sm font-medium">{user.full_name}</h1>
          <p className="text-xs text-gray-500">{user.username}</p>
        </div>
        <LogOut
          onClick={signOut}
          className="w-4.5 text-grey-400 hover:text-grey-7-- transition cursor-pointer"
        />
      </div>
    </div>
  );
};

export default SideBar;
