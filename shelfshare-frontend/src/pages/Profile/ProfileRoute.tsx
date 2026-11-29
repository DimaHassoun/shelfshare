import { useParams } from "react-router-dom";
import { useAppSelector, useCurrentUserId } from "../../Store/hooks.ts";
import { selectUserById } from "../../Store/sliceUsers.ts";
import MyProfile from "./MyProfile.tsx";
import OtherProfile from "./OthersProfile.tsx";

/** Selects the editable or read-only profile for the username in the route. */
export default function ProfileRoute() {
  const { username } = useParams<{ username: string }>();
  const currentUserId = useCurrentUserId();
  const currentUser = useAppSelector((state) => selectUserById(state, currentUserId));

  return username === currentUser?.username
    ? <MyProfile />
    : <OtherProfile username={username} />;
}
