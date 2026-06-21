import Layout from "../components/Layout";
import {
  getStoredUser,
  getUserId,
  getUserName,
  getUserStatus,
} from "../utils/session";

import "../styles/profile.css";

function Profile() {
  const currentUser = getStoredUser();
  const userId =
    getUserId(currentUser) ||
    "Not Available";
  const userName =
    getUserName(currentUser);
  const userEmail =
    currentUser?.email ||
    "Not Available";
  const userStatus = getUserStatus(currentUser);
  const userRole = currentUser?.role || "Player";

  return (

    <Layout>

      <div className="profile-page">
        <h1>
          Player Profile
        </h1>

        <div className="profile-card">
          <div className="profile-row">
            <span>Name</span>
            <strong>
              {userName}
            </strong>
          </div>

          <div className="profile-row">
            <span>Email ID</span>
            <strong>
              {userEmail}
            </strong>
          </div>

          <div className="profile-row">
            <span>User ID</span>
            <strong>
              {userId}
            </strong>
          </div>

          <div className="profile-row">
            <span>Status</span>
            <strong>
              {userStatus}
            </strong>
          </div>

          <div className="profile-row">
            <span>Role</span>
            <strong>
              {userRole}
            </strong>
          </div>
        </div>
      </div>

    </Layout>
  );
}

export default Profile;