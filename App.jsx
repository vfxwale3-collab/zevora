

import React, { useState, useEffect, useRef } from "react";
import { supabase } from "./supabase.jsx";

export default function App() {
  const [page, setPage] = useState("Welcome");
  const [tab, setTab] = useState("Following");
  const [liked, setLiked] = useState([]);
  const [saved, setSaved] = useState([]);
  const [caption, setCaption] = useState("");
  const [search, setSearch] = useState("");
  const [comments, setComments] = useState({});
  const [commentPost, setCommentPost] = useState(null);
  const [commentDraft, setCommentDraft] = useState("");
  const [sharePost, setSharePost] = useState(null);

  const [username, setUsername] = useState("rana");
  const [fullName, setFullName] = useState("Rana");
  const [bio, setBio] = useState("Creating moments. Sharing perspectives.");
  const [editingProfile, setEditingProfile] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [contact, setContact] = useState("");
  const [contactType, setContactType] = useState("email");
  const [otp, setOtp] = useState("");
  const [otpPurpose, setOtpPurpose] = useState("signup");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [profileImage, setProfileImage] = useState("");
  const [authUser, setAuthUser] = useState(null);
  const [stories, setStories] = useState([]);
const [storyProfiles, setStoryProfiles] = useState({});
const [viewedStoryIds, setViewedStoryIds] = useState([]);
const [isLoadingStories, setIsLoadingStories] = useState(false);
  const [activeStoryUserId, setActiveStoryUserId] = useState(null);
const [activeStoryIndex, setActiveStoryIndex] = useState(0);
  const [usernameInput, setUsernameInput] = useState("");
  const [usernameAvailable, setUsernameAvailable] = useState(false);

  const usernameCheckTimer = useRef(null);
  const usernameCheckRequest = useRef(0);

  
const [isLoggingIn, setIsLoggingIn] = useState(false);
const [isSigningUp, setIsSigningUp] = useState(false);
  
  
  const [welcomeType, setWelcomeType] = useState("new");
  const [loginIdentity, setLoginIdentity] = useState("");

  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showCreatePassword, setShowCreatePassword] = useState(false);

  const [posts, setPosts] = useState([
    {
      id: 1, name: "Aarav Mehta", user: "@aarav.jpg",
      avatar: "A", color: "#7956C9",
      caption: "Some moments deserve to be remembered forever. ✨",
      image: "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=900",
      likes: 248, time: "2 hours ago", category: "Photography"
    },
    {
      id: 2, name: "Yashika Sharma", user: "@Yashika.creates",
      avatar: "Y", color: "#B45E9B",
      caption: "Finding beauty in the little things. 🌸",
      image: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=900",
      likes: 512, time: "5 hours ago", category: "Lifestyle"
    },
    {
      id: 3, name: "Dev Malhotra", user: "@dev.visuals",
      avatar: "D", color: "#397E9C",
      caption: "Chasing sunsets and new beginnings.",
      image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=900",
      likes: 176, time: "1 day ago", category: "Travel"
    }
  ]);

  const [registeredUsers, setRegisteredUsers] = useState([]);

useEffect(() => {
  let active = true;

  const restoreProfile = async (user) => {
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("username, full_name, avatar_url")
      .eq("id", user.id)
      .maybeSingle();

    if (!active) return;

    if (error) {
      console.error("Profile loading error:", error.message);
    }

    setEmail(user.email || "");

    setUsername(
      profile?.username || user.user_metadata?.username || ""
    );
    setProfileImage(profile?.avatar_url || "");

    setFullName(
      profile?.full_name || user.user_metadata?.full_name || ""
    );

    setPage("Home");
  };

  const {
    data: { subscription }
  } = supabase.auth.onAuthStateChange((event, session) => {
        setAuthUser(session?.user || null);
    if (event === "INITIAL_SESSION" && session?.user) {
      Promise.resolve().then(() => restoreProfile(session.user));
    }

    if (event === "SIGNED_OUT") {
  setAuthUser(null);
  setProfileImage("");
  setUsername("");
  setFullName("");
  setEmail("");
  setPassword("");
  setLoginIdentity("");
  setPage("Welcome");
    }
  });

  return () => {
    active = false;
    subscription.unsubscribe();
  };
}, []);
  
useEffect(() => {
  if (!authUser) {
    setStories([]);
    setStoryProfiles({});
    setViewedStoryIds([]);
    return;
  }

  let active = true;

  const loadStories = async () => {
    setIsLoadingStories(true);

    try {
      const { data: storyData, error: storyError } = await supabase
        .from("stories")
        .select("id, user_id, media_url, media_type, created_at, expires_at")
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false });

      if (storyError) throw storyError;

      const currentStories = storyData || [];

      if (currentStories.length === 0) {
        if (active) {
          setStories([]);
          setStoryProfiles({});
          setViewedStoryIds([]);
        }
        return;
      }

      const userIds = [...new Set(currentStories.map(story => story.user_id))];

      const [profileResult, viewsResult] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, username, full_name, avatar_url")
          .in("id", userIds),

        supabase
          .from("story_views")
          .select("story_id")
          .eq("viewer_id", authUser.id)
      ]);

      if (profileResult.error) throw profileResult.error;

      if (viewsResult.error) throw viewsResult.error;

      const profileMap = {};

      (profileResult.data || []).forEach(profile => {
        profileMap[profile.id] = profile;
      });

      const viewedIds = (viewsResult.data || []).map(view => view.story_id);

      const storiesWithUrls = await Promise.all(
        currentStories.map(async story => {
          const { data, error } = await supabase.storage
            .from("stories")
            .createSignedUrl(story.media_url, 3600);

          if (error) {
            console.error("Story media error:", error.message);
          }

          return {
            ...story,
            signedUrl: data?.signedUrl || ""
          };
        })
      );

      if (!active) return;

      setStories(storiesWithUrls);
      setStoryProfiles(profileMap);
      setViewedStoryIds(viewedIds);

    } catch (error) {
      console.error("Stories loading error:", error.message);
    } finally {
      if (active) {
        setIsLoadingStories(false);
      }
    }
  };

  loadStories();

  return () => {
    active = false;
  };
}, [authUser]);
  
const openStory = (userId) => {
  const userStories = stories.filter(
    story => story.user_id === userId
  );

  if (userStories.length === 0) return;

  setActiveStoryUserId(userId);
  setActiveStoryIndex(0);
};

useEffect(() => {
  if (!activeStoryUserId || !authUser) return;

  if (activeStoryUserId === authUser.id) return;

  const selectedStories = stories.filter(
    story => story.user_id === activeStoryUserId
  );

  const currentStory = selectedStories[activeStoryIndex];

  if (!currentStory) return;

  let active = true;

  const recordStoryView = async () => {
    const { error } = await supabase
      .from("story_views")
      .upsert(
        {
          story_id: currentStory.id,
          viewer_id: authUser.id,
          viewed_at: new Date().toISOString()
        },
        {
  onConflict: "story_id,viewer_id",
  ignoreDuplicates: true
        }
      );

    if (error) {
      console.error("Story view error:", error.message);
      return;
    }

    if (active) {
      setViewedStoryIds(previous =>
        previous.includes(currentStory.id)
          ? previous
          : [...previous, currentStory.id]
      );
    }
  };

  recordStoryView();

  return () => {
    active = false;
  };
}, [activeStoryUserId, activeStoryIndex, stories, authUser]);
  
  
const go = (nextPage) => {
  setPage(nextPage);
  window.scrollTo({ top: 0, behavior: "smooth" });
};

  const resetSignup = () => {
    setContact(""); setOtp(""); setFullName("");
    setUsernameInput(""); setUsernameAvailable(false);
    setProfileImage(""); setPassword(""); setNewPassword("");
    setConfirmPassword(""); setContactType("email");
    setOtpPurpose("signup"); go("SignupMethod");
  };

  const sendOTP = () => {
  if (!contact.trim()) {
    return alert("Please enter your email address.");
  }

  if (contactType !== "email") {
    return alert("Mobile signup is coming soon. Please use email.");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) {
    return alert("Please enter a valid email address.");
  }

  if (otpPurpose === "forgot") {
    return alert("Password recovery will be enabled in the next update.");
  }

  setContact(contact.trim().toLowerCase());
  go("EnterName");
};

const verifyOTP = () => {
  return alert("Email OTP is disabled. Please continue using email signup.");
};
  
  

const checkUsername = (value) => {
  const clean = value.toLowerCase().replace(/[^a-z0-9._]/g, "");
  setUsernameInput(clean);

  const requestId = ++usernameCheckRequest.current;

  if (usernameCheckTimer.current) {
    clearTimeout(usernameCheckTimer.current);
  }

  const taken = [
    "admin",
    "support",
    "zevora",
    "aarav.jpg",
    "yashika.creates",
    "dev.visuals"
  ];

  const existsLocally = registeredUsers.some(
    user => user.username?.toLowerCase() === clean
  );

  const isStylo = /^[a-z]{4,5}$/.test(clean);

  if (
    clean.length < 4 ||
    taken.includes(clean) ||
    existsLocally ||
    isStylo
  ) {
    setUsernameAvailable(false);
    return;
  }

  setUsernameAvailable(false);

  usernameCheckTimer.current = setTimeout(async () => {
    const { data, error } = await supabase.rpc(
  "check_username_available",
  { p_username: clean }
);

    if (requestId !== usernameCheckRequest.current) {
      return;
    }

    if (error) {
      console.error("Username check error:", error.message);
      alert("Could not verify username. Please try again.");
      return;
    }

    setUsernameAvailable(data === true);
  }, 500);
};



  const suggestUsernames = () => {
    const base = fullName.toLowerCase().trim()
      .replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, "");
    return [base || "creator", (base || "creator") + ".official",
      (base || "creator") + "_", (base || "creator") + "01"];
  };

  const validPassword = value => value.length >= 8 &&
    /[A-Z]/.test(value) && /[0-9]/.test(value) &&
    /[^A-Za-z0-9]/.test(value);


const finishLogin = async () => {
  if (isLoggingIn) return;

  if (!loginIdentity.trim() || !password.trim()) {
    return alert("Enter your email and password.");
  }

  const emailAddress = loginIdentity.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAddress)) {
    return alert("Please enter your registered email address.");
  }

  setIsLoggingIn(true);

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: emailAddress,
      password: password
    });

    if (error) {
      return alert(error.message);
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("username, full_name, avatar_url")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Profile loading error:", profileError.message);
      alert("Login successful, but profile could not be loaded. Please check your database permissions.");
    }

    if (profile) {
  setUsername(profile.username || "");
  setFullName(profile.full_name || "");
  setProfileImage(profile.avatar_url || "");
    }

    setEmail(emailAddress);
    setWelcomeType("back");
    go("Success");

  } catch (error) {
    alert("Login failed: " + error.message);
  } finally {
    setIsLoggingIn(false);
  }
};
  
  
const finishSignup = async () => {
  if (isSigningUp) return;

  if (!validPassword(password)) {
    return alert("Password does not meet all security requirements.");
  }

  if (contactType !== "email") {
    return alert("Please sign up using email for now. Mobile signup is coming soon.");
  }

  const emailAddress = contact.trim().toLowerCase();

  if (!emailAddress) {
    return alert("Please enter your email address.");
  }

  setIsSigningUp(true);

  try {
    const { data, error } = await supabase.auth.signUp({
      email: emailAddress,
      password: password,
      options: {
        data: {
          username: usernameInput,
          full_name: fullName
        }
      }
    });

    if (error) {
      return alert(error.message);
    }

    setEmail(emailAddress);
    setUsername(usernameInput);
    setPassword("");
    setLoginIdentity("");

    if (data.session) {
      setWelcomeType("new");
      go("Success");
    } else {
      alert("Account created! Please check your email and confirm your account before logging in.");
      go("Welcome");
    }

  } catch (error) {
    alert("Signup failed: " + error.message);
  } finally {
    setIsSigningUp(false);
  }
};


  const finishReset = () => {
    if (!validPassword(newPassword)) return alert("Choose a stronger password.");
    if (newPassword !== confirmPassword) return alert("Passwords do not match.");
    setPassword(newPassword);
    alert("Demo password reset successful. Please login.");
    setLoginIdentity(contact); setOtp(""); go("Login");
  };

  const publishPost = () => {
    if (!caption.trim()) return alert("Please write a caption first.");
    const newPost = {
      id: Date.now(), name: "You", user: "@" + username,
      avatar: username.charAt(0).toUpperCase(), color: "#7956C9",
      caption: caption.trim(),
      image: "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=900",
      likes: 0, time: "Just now", category: "Your post"
    };
    setPosts(old => [newPost, ...old]);
    setCaption(""); setTab("Following"); go("Home");
  };

  const toggleLike = id => setLiked(old =>
    old.includes(id) ? old.filter(item => item !== id) : [...old, id]
  );

  const toggleSave = id => setSaved(old =>
    old.includes(id) ? old.filter(item => item !== id) : [...old, id]
  );

  const addComment = () => {
    if (!commentDraft.trim() || !commentPost) return;
    const item = {
      id: Date.now(), name: fullName || "You",
      user: "@" + username, text: commentDraft.trim()
    };
    setComments(old => ({
      ...old, [commentPost]: [...(old[commentPost] || []), item]
    }));
    setCommentDraft("");
  };

  const sharePostNow = async (post) => {
    const url = window.location.href + "#post-" + post.id;
    const text = post.caption + " — " + post.user;
    if (navigator.share) {
      try { await navigator.share({ title: "ZEVORA post", text, url }); }
      catch (error) { /* Share sheet closed by user */ }
    } else if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        alert("Post link copied.");
      } catch (error) { alert("Sharing is not available in this browser."); }
    } else {
      alert("Sharing is not available in this browser.");
    }
  };
 
  const styles = `
    *{box-sizing:border-box}
    body{margin:0;background:#09090D;color:#F4F0FA;font-family:Arial,sans-serif}
    button,input,textarea{font:inherit}
    button{cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .16s,box-shadow .18s,background .18s,border-color .18s,filter .18s}
    button:active{transform:scale(.95);filter:brightness(.88);box-shadow:0 2px 10px #8965D966,inset 0 2px 5px #00000055}
    button:focus-visible{outline:2px solid #B49AFF;outline-offset:3px}
    button:disabled{opacity:.42;cursor:not-allowed;transform:none;box-shadow:none}
    .app{max-width:520px;min-height:100vh;margin:auto;background:#09090D;padding-bottom:82px;overflow:hidden}
    .purple{color:#B49AFF}.muted{color:#96909F}
    .top{height:66px;display:flex;align-items:center;justify-content:space-between;padding:0 16px;border-bottom:1px solid #292530;position:sticky;top:0;background:#09090D;z-index:5}
    .logo{font-size:25px;font-weight:900;letter-spacing:2px}
    .headerBtn{background:none;border:0;color:white;font-size:22px;padding:9px;border-radius:10px}
    .headerBtn:hover{background:#211A30;color:#B49AFF}
    .content{padding:20px}
    .card{background:#14121B;border:1px solid #292530;border-radius:17px;padding:16px;margin-bottom:16px}
    .btn{width:100%;padding:16px;border:1px solid #B49AFF;border-radius:13px;background:linear-gradient(110deg,#7952C8,#A17BEA);color:white;font-weight:750;font-size:15px;box-shadow:0 7px 22px #8965D955,inset 0 1px 0 #FFFFFF40}
    .btn:hover{box-shadow:0 9px 28px #8965D977;filter:brightness(1.08)}
    .outline{width:100%;padding:15px;border-radius:13px;border:1px solid #65528A;background:#17151E;color:#E9DFFF;font-weight:650;box-shadow:0 5px 16px #00000040}
    .outline:hover{background:#282033;border-color:#B49AFF;box-shadow:0 0 20px #8965D955}
    .field{width:100%;padding:16px;border-radius:12px;border:1px solid #393342;background:#17151E;color:white;margin:9px 0 18px;outline:none}
    .field:focus{border-color:#A58AF5;box-shadow:0 0 0 3px #8965D922}
    .nav{position:fixed;bottom:0;left:0;right:0;max-width:520px;margin:auto;height:74px;display:flex;justify-content:space-around;align-items:center;background:#121118;border-top:1px solid #292530;z-index:10;padding-bottom:4px}
    .nav button{background:none;border:0;color:#96909F;font-size:11px;display:flex;flex-direction:column;align-items:center;gap:5px;min-width:54px;padding:8px;border-radius:10px}
    .nav button.active{color:#B49AFF;text-shadow:0 0 15px #8965D9}
    .nav span{font-size:23px}
    .story{display:flex;gap:15px;overflow-x:auto;padding:16px 0 20px;scrollbar-width:none}
    .storyItem{min-width:58px;text-align:center;font-size:11px;color:#BEB8C8}
    .avatar{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;font-weight:bold;font-size:19px;margin:auto auto 7px;border:2px solid #A58AF5;overflow:hidden;flex-shrink:0}
    .avatar img{width:100%;height:100%;object-fit:cover}
    .postImg{width:100%;height:250px;object-fit:cover;border-radius:13px;margin-top:13px;background:#211D2A;display:block}
    .postAction{background:none;border:0;color:white;font-size:22px;padding:7px 9px;border-radius:10px;min-width:40px}
    .postAction:hover{background:#292033}
    .tabs{display:flex;gap:25px;border-bottom:1px solid #292530;padding:10px 0;margin-bottom:16px}
    .tabs button{background:none;border:0;color:#96909F;padding:9px 0}
    .tabs button.selected{color:#B49AFF;border-bottom:2px solid #B49AFF}
    .welcome{min-height:100vh;display:flex;flex-direction:column;justify-content:space-between;padding:30px 25px 38px;position:relative;overflow:hidden;background:radial-gradient(ellipse at 50% 39%,#34214f 0%,transparent 48%),radial-gradient(ellipse at 0% 100%,#211632,transparent 48%),#09090D}
    .welcomeBrand{font-size:25px;font-weight:900;letter-spacing:3px;position:relative}
    .welcomeCenter{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;gap:19px;padding:30px 0}
    .brandMark{width:112px;height:112px;border:1px solid #8965D9;border-radius:32px;background:linear-gradient(145deg,#332147,#15101E);display:grid;place-items:center;box-shadow:0 0 45px #8965D966;animation:float 4s ease-in-out infinite}
    .brandMark span{font-size:69px;font-weight:900;color:#B49AFF;text-shadow:0 0 25px #8965D9}
    @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}
    .welcomeTitle{font-size:39px;line-height:1.16;letter-spacing:-1.5px;margin:0}
    .welcomeTag{color:#B49AFF;font-size:10px;letter-spacing:3px;font-weight:bold}
    .welcomeDesc{color:#A29BAF;font-size:14px;line-height:1.8;max-width:300px;margin:0}
    .welcomeActions{position:relative;display:grid;gap:14px}
    .authPage{min-height:100vh;background:radial-gradient(ellipse at 100% 0%,#2b1e40,transparent 40%),#09090D}
    .authContent{padding:25px 22px 45px}
    .authLogo{font-size:28px;font-weight:900;letter-spacing:2px;margin:25px 0}
    .authTitle{font-size:31px;margin:12px 0}
    .backBtn{background:#17151E;border:1px solid #393342;color:#B49AFF;font-size:14px;padding:11px 16px;border-radius:10px}
    .backBtn:hover{border-color:#B49AFF;box-shadow:0 0 16px #8965D944}
    .textBtn{background:transparent;border:0;color:#B49AFF;padding:10px;border-radius:8px}
    .textBtn:hover{background:#211A30}
    .smallText{font-size:12px;line-height:1.6}
    .sectionTitle{font-size:23px;margin:4px 0 16px}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:11px}
    .interest{padding:20px 14px;border:1px solid #292530;border-radius:14px;background:#14121B}
    .profileGrid{display:grid;grid-template-columns:repeat(3,1fr);gap:3px;margin-top:22px}
    .profileGrid img{width:100%;aspect-ratio:1;object-fit:cover}
    .empty{text-align:center;padding:45px 15px;color:#96909F}
  `;
  
  function Header() {
    return (
      <header className="top">
        <div className="logo">ZE<span className="purple">V</span>ORA</div>
        <div>
          <button className="headerBtn" onClick={() => go("Explore")} aria-label="Explore">⌕</button>
          <button className="headerBtn" onClick={() => go("Notifications")} aria-label="Notifications">♧</button>
          <button className="headerBtn" onClick={() => go("Chat")} aria-label="Messages">♡</button>
        </div>
      </header>
    );
  }

  function BottomNav() {
    const items = [
      ["Home", "⌂"], ["Explore", "⌕"], ["Create", "＋"],
      ["Chat", "✉"], ["Profile", "◉"]
    ];
    return (
      <nav className="nav">
        {items.map(([name, icon]) => (
          <button key={name} className={page === name ? "active" : ""}
            onClick={() => go(name)}>
            <span>{icon}</span>{name}
          </button>
        ))}
      </nav>
    );
  }

  function Welcome() {
    return (
      <div className="welcome">
        <div className="welcomeBrand">ZE<span className="purple">V</span>ORA</div>
        <div className="welcomeCenter">
          <div className="brandMark"><span>Z</span></div>
          <div className="welcomeTag">THE NEXT SOCIAL EXPERIENCE</div>
          <h1 className="welcomeTitle">
            Your World.<br /><span className="purple">Your People.</span>
          </h1>
          <p className="welcomeDesc">
            A place to express yourself, discover new perspectives
            and connect with people who matter.
          </p>
          <div className="welcomeTag">CONNECT ✦ CREATE ✦ DISCOVER</div>
        </div>
        <div className="welcomeActions">
          <button className="btn" onClick={resetSignup}>Get Started →</button>
          <button className="outline" onClick={() => go("Login")}>
            I already have an account
          </button>
          <p className="muted" style={{textAlign:"center",fontSize:10,letterSpacing:2,marginTop:10}}>
            YOUR WORLD STARTS HERE.
          </p>
        </div>
      </div>
    );
  }

  function AuthShell({ title, subtitle, children }) {
    return (
      <div className="authPage">
        <div className="authContent">
          <button className="backBtn" onClick={() => go("Welcome")}>← Back</button>
          <div className="authLogo">ZE<span className="purple">V</span>ORA</div>
          <h1 className="authTitle">{title}</h1>
          <p className="muted">{subtitle}</p>
          {children}
        </div>
      </div>
    );
  }

  

function Login() {
  return AuthShell({
    title: "Welcome back.",
    subtitle: "Your people are waiting.",
    children: (
      <>
        <form onSubmit={event => {
          event.preventDefault();
          finishLogin();
        }}>
          <label className="muted smallText">
            Email address
          </label>

          <input
            className="field"
            type="email"
            placeholder="Enter your registered email"
            value={loginIdentity}
            onChange={event => setLoginIdentity(event.target.value)}
            required
          />

          <label className="muted smallText">
            Password
          </label>

          <div style={{position:"relative"}}>
            <input
              className="field"
              type={showLoginPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={event => setPassword(event.target.value)}
              required
              style={{paddingRight:50}}
            />

            <button
              type="button"
              onClick={() => setShowLoginPassword(!showLoginPassword)}
              style={{
                position:"absolute",
                right:14,
                top:17,
                background:"transparent",
                border:"none",
                color:"#A99BBE",
                cursor:"pointer",
                fontSize:18
              }}
              aria-label={showLoginPassword ? "Hide password" : "Show password"}
            >
              {showLoginPassword ? "🙈" : "👁️"}
            </button>
          </div>

          <div style={{textAlign:"right", marginBottom:15}}>
            <button
              type="button"
              className="textBtn"
              onClick={() => alert("Password recovery is coming soon.")}
            >
              Forgot Password?
            </button>
          </div>

          
<button
  className="btn"
  type="submit"
  disabled={isLoggingIn}
  style={{opacity: isLoggingIn ? 0.7 : 1}}
>
  {isLoggingIn ? "Logging in..." : "Login →"}
</button>

        </form>

        <div style={{textAlign:"center", marginTop:25}}>
          <p className="muted smallText">New to ZEVORA?</p>

          <button
            className="outline"
            onClick={resetSignup}
          >
            Create New Account
          </button>
        </div>
      </>
    )
  });
}



  function SignupMethod() {
    return (
      <AuthShell title="Create your account." subtitle="Choose how you want to join ZEVORA.">
        <div className="card" style={{marginTop:28}}>
          <button className="outline" onClick={() => {
            setContactType("mobile"); go("SignupContact");
          }}>▣<br />Continue with Mobile</button>
          <div style={{height:14}} />
          <button className="outline" onClick={() => {
            setContactType("email"); go("SignupContact");
          }}>✉<br />Continue with Gmail</button>
        </div>
        <p className="muted smallText" style={{textAlign:"center"}}>
          By continuing, you agree to ZEVORA's terms and privacy policy.
        </p>
        <button className="textBtn" style={{width:"100%",marginTop:18}}
          onClick={() => go("Login")}>Already have an account? Login</button>
      </AuthShell>
    );
  }

  
function SignupContact() {
  return AuthShell({
    title: "Create your account.",
    subtitle: "Enter your email address to get started.",
    children: (
      <>
        <form onSubmit={event => {
          event.preventDefault();
          sendOTP();
        }}>
          <label className="muted smallText">
            Email address
          </label>

          <input
            className="field"
            type="email"
            inputMode="email"
            placeholder="Enter your email address"
            value={contact}
            onChange={event => setContact(event.target.value)}
            maxLength={100}
            required
          />

          <button className="btn" type="submit">
            Continue →
          </button>
        </form>

        <p className="muted smallText" style={{marginTop:20}}>
          We will send a confirmation link to your email
          address after account creation.
        </p>
      </>
    )
  });
}


function OTPPage() {
  return AuthShell({
    title: "Verify your contact.",
    subtitle: `Enter the 6-digit OTP sent to ${contact}.`,
    children: (
      <>
        <form onSubmit={event => {
          event.preventDefault();
          verifyOTP();
        }}>
          <label className="muted smallText">Verification code</label>

          <input
            className="field"
            type="text"
            inputMode="numeric"
            placeholder="Enter 123456"
            value={otp}
            onChange={event => setOtp(
              event.target.value.replace(/[^0-9]/g, "").slice(0, 6)
            )}
            maxLength={6}
            required
          />

          <button className="btn" type="submit">
            Verify OTP →
          </button>
        </form>

        <p className="muted smallText" style={{marginTop:18}}>
          Demo OTP: 123456
        </p>

        <button
          className="textBtn"
          onClick={() => alert("Demo OTP: 123456")}
        >
          Resend OTP
        </button>
      </>
    )
  });
}
  
  
function EnterName() {
  return AuthShell({
    title: "What should we call you?",
    subtitle: "Enter your name. You can change your profile details later.",
    children: (
      <form onSubmit={event => {
        event.preventDefault();
        if (!fullName.trim()) {
          return alert("Please enter your name.");
        }
        checkUsername(suggestUsernames()[0]);
        go("ChooseUsername");
      }}>
        <label className="muted smallText">Your name</label>

        <input
          className="field"
          placeholder="Enter your full name"
          value={fullName}
          onChange={event => setFullName(event.target.value)}
          maxLength={40}
          required
        />

        <button className="btn" type="submit">
          Confirm Name →
        </button>
      </form>
    )
  });
}

  
function ChooseUsername() {
  const suggestions = suggestUsernames();
  const isStylo = /^[a-z]{4,5}$/.test(usernameInput);

  return AuthShell({
    title: "Choose your username.",
    subtitle: "This is how people will find you on ZEVORA.",
    children: (
      <>
        <label className="muted smallText">Username</label>

        <div style={{position:"relative"}}>
          <input
            className="field"
            placeholder="Choose a unique username"
            value={usernameInput}
            onChange={event => checkUsername(event.target.value)}
            maxLength={24}
            style={{
              borderColor: usernameInput.length < 4
                ? "#393342"
                : usernameAvailable ? "#42B883" : "#E45D73",
              paddingRight: 48
            }}
          />

          <span style={{
            position:"absolute",
            right:16,
            top:23,
            color:usernameAvailable ? "#42B883" : "#E45D73",
            fontSize:19
          }}>
            {usernameInput.length < 4
              ? ""
              : usernameAvailable ? "✓" : "✕"}
          </span>
        </div>

        <p className="smallText" style={{
          color: usernameAvailable ? "#42B883" : "#E45D73",
          marginTop:-10
        }}>
          {usernameInput.length === 0
            ? "Choose a username."
            : usernameInput.length < 4
              ? "At least 4 characters required."
              : isStylo
                ? "This Stylo username requires ZEVORA Admin approval."
                : usernameAvailable
                  ? "Username available!"
                  : "This username is already taken."}
        </p>

        <p className="muted smallText">Suggestions for you</p>

        {suggestions.map(suggestion => (
          <button
            key={suggestion}
            className="outline"
            style={{marginBottom:9,textAlign:"left"}}
            onClick={() => checkUsername(suggestion)}
          >
            @{suggestion} <span className="purple">＋</span>
          </button>
        ))}

        <button
          className="btn"
          disabled={!usernameAvailable}
          onClick={() => {
            setUsername(usernameInput);
            go("ProfilePicture");
          }}
          style={{
            marginTop:16,
            opacity:usernameAvailable ? 1 : .45
          }}
        >
          Confirm Username →
        </button>
      </>
    )
  });
}



  function ProfilePicture() {
    const selectImage = event => {
      const file = event.target.files?.[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) return alert("Please select an image file.");
      if (file.size > 5*1024*1024) return alert("Image must be smaller than 5 MB.");
      const reader = new FileReader();
      reader.onload = () => setProfileImage(reader.result);
      reader.readAsDataURL(file);
    };
    return (
      <AuthShell title="Make it yours."
        subtitle="Add a profile picture so people can recognize you.">
        <div style={{display:"flex",justifyContent:"center",margin:"35px 0"}}>
          <div className="avatar" style={{width:130,height:130,fontSize:40,background:"#292530",border:"2px solid #A58AF5"}}>
            {profileImage?<img src={profileImage} alt="Profile preview"/>:fullName.charAt(0).toUpperCase()}
          </div>
        </div>
        <label className="btn" style={{display:"block",textAlign:"center",cursor:"pointer"}}>
          Choose Profile Picture
          <input type="file" accept="image/*" onChange={selectImage} style={{display:"none"}}/>
        </label>
        <button className="outline" style={{marginTop:14}} onClick={() => go("CreatePassword")}>Continue →</button>
        <button className="textBtn" style={{width:"100%",marginTop:10}}
          onClick={() => {setProfileImage("");go("CreatePassword");}}>Skip for now</button>
      </AuthShell>
    );
  }

  function PasswordRules({value}) {
    const rules = [
      ["At least 8 characters",value.length>=8],
      ["One capital letter (A-Z)",/[A-Z]/.test(value)],
      ["One number (0-9)",/[0-9]/.test(value)],
      ["One special character (@, #, !)",/[^A-Za-z0-9]/.test(value)]
    ];
    return (
      <div className="card" style={{marginTop:5}}>
        <b className="smallText">Password requirements</b>
        {rules.map(([label,valid]) => (
          <div key={label} className="smallText"
            style={{color:valid?"#42B883":"#96909F",marginTop:10}}>
            {valid?"✓":"○"} {label}
          </div>
        ))}
      </div>
    );
  }

  


function CreatePassword() {
  return AuthShell({
    title: "Secure your account.",
    subtitle: "Create a strong password to protect your ZEVORA account.",
    children: (
      <form onSubmit={event => {
        event.preventDefault();
        finishSignup();
      }}>
        <label className="muted smallText">Create password</label>

        <div style={{position:"relative"}}>
          <input
            className="field"
            type={showCreatePassword ? "text" : "password"}
            placeholder="Create a strong password"
            value={password}
            onChange={event => setPassword(event.target.value)}
            required
            style={{paddingRight:50}}
          />

          <button
            type="button"
            onClick={() => setShowCreatePassword(!showCreatePassword)}
            style={{
              position:"absolute",
              right:14,
              top:17,
              background:"transparent",
              border:"none",
              color:"#A99BBE",
              cursor:"pointer",
              fontSize:18
            }}
            aria-label={showCreatePassword ? "Hide password" : "Show password"}
          >
            {showCreatePassword ? "🙈" : "👁️"}
          </button>
        </div>

        <PasswordRules value={password} />

        
<button
  className="btn"
  type="submit"
  disabled={!validPassword(password) || isSigningUp}
  style={{opacity: isSigningUp ? 0.7 : 1}}
>
  {isSigningUp ? "Creating account..." : "Create My Account →"}
</button>

      </form>
    )
  });
}



  
  function ForgotContact() {
  return (
    <AuthShell
      title="Password recovery"
      subtitle="Password recovery is not available yet."
    >
      <p className="muted smallText" style={{ marginTop: 20 }}>
        We are working on a secure password reset system.
        It will be available in a future update.
      </p>

      <button
        className="btn"
        style={{ width: "100%", marginTop: 20 }}
        onClick={() => {
          setContact("");
          setOtpPurpose("signup");
          go("Login");
        }}
      >
        Back to Login →
      </button>
    </AuthShell>
  );
  }

 

function ResetPassword() {
  return AuthShell({
    title: "Create a new password.",
    subtitle: "Your contact has been verified. Choose a new strong password.",
    children: (
      <form onSubmit={event => {
        event.preventDefault();
        finishReset();
      }}>
        <label className="muted smallText">New password</label>

        <input
          className="field"
          type="password"
          placeholder="Enter new password"
          value={newPassword}
          onChange={event => setNewPassword(event.target.value)}
          required
        />

        <PasswordRules value={newPassword} />

        <label className="muted smallText">Confirm new password</label>

        <input
          className="field"
          type="password"
          placeholder="Re-enter new password"
          value={confirmPassword}
          onChange={event => setConfirmPassword(event.target.value)}
          required
        />

        <button
          className="btn"
          type="submit"
          disabled={!validPassword(newPassword) || newPassword !== confirmPassword}
        >
          Reset Password →
        </button>
      </form>
    )
  });
}

  function Success() {
    useEffect(() => {
      const timer = setTimeout(() => {
        setPassword(""); setLoginIdentity(""); go("Home");
      },2600);
      return () => clearTimeout(timer);
    },[]);
    return (
      <div style={{minHeight:"100vh",display:"grid",placeItems:"center",textAlign:"center",padding:25,
        background:"radial-gradient(ellipse at center,#34214f 0%,#09090D 65%)"}}>
        <div>
          <div className="brandMark" style={{margin:"auto auto 28px"}}><span>Z</span></div>
          <div className="welcomeTag">{welcomeType==="new"?"ACCOUNT CREATED":"LOGIN SUCCESSFUL"}</div>
          <h1 style={{fontSize:34,margin:"18px 0 5px"}}>
            {welcomeType==="new"?"Welcome to":"Welcome back,"}
          </h1>
          <h1 className="purple" style={{fontSize:36,margin:"0 0 12px"}}>
            {welcomeType==="new"?"ZEVORA":"Buddy!"}
          </h1>
          <p className="muted">Your World. Your People.</p>
          <p className="muted smallText">Taking you to your world...</p>
        </div>
      </div>
    );
  }

  function PostCard({post}) {
    const isLiked = liked.includes(post.id);
    const isSaved = saved.includes(post.id);
    const postComments = comments[post.id] || [];
    const count = post.likes + (isLiked ? 1 : 0);

    return (
      <article className="card" id={"post-"+post.id} style={{padding:15}}>
        <div style={{display:"flex",alignItems:"center",gap:11}}>
          <div className="avatar" style={{margin:0,width:44,height:44,background:post.color}}>
            {post.avatar}
          </div>
          <div style={{minWidth:0}}>
            <b style={{fontSize:14}}>{post.name}</b>
            <div className="muted smallText">{post.user} · {post.time || "Recently"}</div>
          </div>
          <button className="postAction" style={{marginLeft:"auto"}} aria-label="More options"
            onClick={() => alert("More post options will be added later.")}>•••</button>
        </div>

        <p style={{fontSize:14,lineHeight:1.65,margin:"15px 0 8px"}}>
          {post.caption}
        </p>

        <img className="postImg" src={post.image} alt="Post"
          onError={event => {event.currentTarget.style.display="none";}}/>

        <div style={{display:"flex",alignItems:"center",gap:9,paddingTop:12}}>
          <button className="postAction" aria-label="Like post"
            onClick={() => toggleLike(post.id)}
            style={{color:isLiked?"#F06B91":"white",fontSize:25,
              animation:isLiked?"heartPop .28s ease":"none"}}>
            {isLiked?"♥":"♡"}
          </button>

          <button className="postAction" aria-label="Comment"
            onClick={() => {setCommentPost(post.id);setCommentDraft("");}}>
            ◯
          </button>

          <button className="postAction" aria-label="Share post"
            onClick={() => sharePostNow(post)}>
            ↗
          </button>

          <button className="postAction" aria-label="Save post"
            style={{marginLeft:"auto",color:isSaved?"#B49AFF":"white"}}
            onClick={() => toggleSave(post.id)}>
            {isSaved?"▣":"▱"}
          </button>
        </div>

        <div style={{display:"flex",gap:13,alignItems:"center",marginTop:3}}>
          <b className="smallText">{count.toLocaleString()} likes</b>
          <button className="textBtn smallText" style={{padding:3}}
            onClick={() => {setCommentPost(post.id);setCommentDraft("");}}>
            {postComments.length} comments
          </button>
        </div>

        {commentPost===post.id && (
          <div style={{position:"fixed",inset:0,zIndex:30,background:"#000000B8",
            display:"flex",alignItems:"flex-end",justifyContent:"center"}}
            onClick={() => setCommentPost(null)}>
            <div onClick={event => event.stopPropagation()}
              style={{width:"100%",maxWidth:520,maxHeight:"78vh",overflowY:"auto",
                background:"#17151E",border:"1px solid #393342",
                borderRadius:"22px 22px 0 0",padding:20}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <h3 style={{margin:"0 0 16px"}}>Comments</h3>
                <button className="postAction" onClick={() => setCommentPost(null)}>✕</button>
              </div>

              {postComments.length===0
                ? <div className="empty" style={{padding:25}}>Be the first to comment.</div>
                : postComments.map(comment => (
                  <div key={comment.id} style={{padding:"12px 0",borderBottom:"1px solid #292530"}}>
                    <b className="smallText">{comment.name}</b>
                    <span className="muted smallText"> {comment.user}</span>
                    <p style={{fontSize:14,margin:"6px 0 0",lineHeight:1.5}}>{comment.text}</p>
                  </div>
                ))}

              <form onSubmit={event => {event.preventDefault();addComment();}}
                style={{display:"flex",gap:8,marginTop:18}}>
                <input className="field" style={{margin:0,minWidth:0}}
                  placeholder="Write a comment..." value={commentDraft}
                  onChange={event => setCommentDraft(event.target.value)} />
                <button className="btn" style={{width:"auto",padding:"12px 16px"}}
                  type="submit" disabled={!commentDraft.trim()}>Post</button>
              </form>
            </div>
          </div>
        )}
      </article>
    );
  }

  
      
function Home() {
  const visiblePosts = tab === "Following"
    ? posts
    : [...posts].sort((a, b) => b.likes - a.likes);

  const storyGroups = Object.values(
    stories.reduce((groups, story) => {
      if (!groups[story.user_id]) {
        groups[story.user_id] = {
          userId: story.user_id,
          items: []
        };
      }

      groups[story.user_id].items.push(story);
      return groups;
    }, {})
  );

  const ownStoryGroup = storyGroups.find(
    group => group.userId === authUser?.id
  );

  const otherStoryGroups = storyGroups.filter(
    group => group.userId !== authUser?.id
  );
const activeStoryItems = stories.filter(
  story => story.user_id === activeStoryUserId
);

const activeStory = activeStoryItems[activeStoryIndex];

const activeStoryProfile = storyProfiles[activeStoryUserId];

const activeStoryName =
  activeStoryUserId === authUser?.id
    ? "Your story"
    : activeStoryProfile?.username ||
      activeStoryProfile?.full_name ||
      "User";
  return (
    <>
      <style>{`
        @keyframes heartPop {
          0% { transform: scale(.7) }
          55% { transform: scale(1.35) }
          100% { transform: scale(1) }
        }
      `}</style>

      <Header />

      <main className="content">
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center"
        }}>
          <div>
            <h2 style={{ margin: "0 0 4px" }}>Your world.</h2>
            <span className="muted smallText">
              A little inspiration for today
            </span>
          </div>

          <span className="purple">✦ Discover life</span>
        </div>

        <div className="story">
          <div
  className="storyItem"
            onClick={() => openStory(authUser.id)}
  style={{
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 6
  }}
>
            <div style={{
              position: "relative",
              display: "inline-block",
              overflow: "visible"
            }}>
              <div
                className="avatar"
                style={{
                  border: ownStoryGroup
                    ? "3px solid #7956C9"
                    : "2px solid #555"
                }}
              >
                {profileImage ? (
                  <img
                    src={profileImage}
                    alt="Your profile"
                    style={{
                      width: "100%",
                      height: "100%",
                      borderRadius: "50%",
                      objectFit: "cover"
                    }}
                  />
                ) : (
                  (username || "Y").charAt(0).toUpperCase()
                )}
              </div>

              <span style={{
                position: "absolute",
                right: -4,
                bottom: -2,
                zIndex: 5,
                width: 21,
                height: 21,
                borderRadius: "50%",
                background: "#7956C9",
                color: "white",
                border: "2px solid #09090D",
                display: "grid",
                placeItems: "center",
                fontSize: 15,
                lineHeight: 1
              }}>
                +
              </span>
            </div>

            Your story
          </div>

          {otherStoryGroups.map(group => {
            const profile = storyProfiles[group.userId];
            const name = profile?.username || profile?.full_name || "User";

            const allViewed = group.items.every(story =>
              viewedStoryIds.includes(story.id)
            );

            return (
              <div
  className="storyItem"
  key={group.userId}
                onClick={() => openStory(group.userId)}
  style={{
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 6
  }}
>
                <div
                  className="avatar"
                  style={{
                    border: allViewed
                      ? "2px solid #555"
                      : "3px solid #7956C9",
                    padding: 2
                  }}
                >
                  {profile?.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt={name}
                      style={{
                        width: "100%",
                        height: "100%",
                        borderRadius: "50%",
                        objectFit: "cover"
                      }}
                    />
                  ) : (
                    name.charAt(0).toUpperCase()
                  )}
                </div>

                {name}
              </div>
            );
          })}
        </div>

        <div className="tabs">
          {["Following", "Discover"].map(item => (
            <button
              key={item}
              className={tab === item ? "selected" : ""}
              onClick={() => setTab(item)}
            >
              {item}
            </button>
          ))}
        </div>

        {tab === "Discover" && (
          <p className="muted smallText" style={{ margin: "-5px 0 15px" }}>
            Popular posts from the ZEVORA community
          </p>
        )}

        {visiblePosts.length === 0
          ? (
            <div className="empty">
              No posts to show yet. Create the first one.
            </div>
          )
          : visiblePosts.map(post => (
            <PostCard key={post.id} post={post} />
          ))}
      </main>
  
      {activeStory && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "#08080D",
            display: "flex",
            flexDirection: "column",
            color: "white"
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "18px 16px",
              background: "#08080D"
            }}
          >
            <div>
              <strong>{activeStoryName}</strong>
              <div
                style={{
                  fontSize: 12,
                  color: "#999",
                  marginTop: 3
                }}
              >
                Story
              </div>
            </div>

            <button
              onClick={() => {
                setActiveStoryUserId(null);
                setActiveStoryIndex(0);
              }}
              style={{
                background: "transparent",
                border: "none",
                color: "white",
                fontSize: 28,
                cursor: "pointer"
              }}
            >
              ×
            </button>
          </div>

          <div
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden"
            }}
          >
            {activeStory.signedUrl ? (
              activeStory.media_type === "video" ? (
                <video
                  src={activeStory.signedUrl}
                  controls
                  autoPlay
                  playsInline
                  style={{
                    width: "100%",
                    maxHeight: "100%",
                    objectFit: "contain"
                  }}
                />
              ) : (
                <img
                  src={activeStory.signedUrl}
                  alt="Story"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "contain"
                  }}
                />
              )
            ) : (
              <p>Unable to load this story.</p>
            )}
          </div>
        </div>
      )}
      
      
      <BottomNav />
    </>
  );
}
  
   
 
                        
    
                
    function Explore() {
    const interests = ["Photography","Travel","Art & Design",
      "Lifestyle","Technology","Fashion"];
    const filtered = interests.filter(item =>
      item.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <>
        <Header/>
        <div className="content">
          <h2 className="sectionTitle">Explore</h2>
          <input className="field" placeholder="⌕ Search interests..."
            value={search} onChange={event => setSearch(event.target.value)}/>
          <h3>Discover your interests</h3>
          <div className="grid">
            {filtered.map(item => (
              <div className="interest" key={item}>
                {item}
                <p className="muted smallText">Explore posts →</p>
              </div>
            ))}
          </div>
          {filtered.length===0 && <div className="empty">No matching interests found.</div>}
        </div>
        <BottomNav/>
      </>
    );
  }

  function Create() {
    return (
      <>
        <Header/>
        <div className="content">
          <h2 className="sectionTitle">Create a post</h2>
          <div className="card">
            <div style={{padding:35,textAlign:"center",border:"1px dashed #65528A",borderRadius:12}}>
              <div style={{fontSize:28}}>＋</div>
              <p className="muted">Photo upload coming soon</p>
            </div>
            <textarea className="field" rows={5}
              placeholder="Write a caption..." value={caption}
              onChange={event => setCaption(event.target.value)}/>
            <button className="btn" onClick={publishPost}>Publish Post →</button>
          </div>
        </div>
        <BottomNav/>
      </>
    );
  }

  function Chat() {
    return (
      <>
        <Header/>
        <div className="content">
          <h2 className="sectionTitle">Messages</h2>
          <input className="field" placeholder="Search conversations..."/>
          {[
            ["Aarav Mehta","Hey! How are you?","A","#7956C9"],
            ["Kiara Sharma","That looks beautiful ✨","K","#B45E9B"],
            ["Dev Malhotra","Let's connect soon.","D","#397E9C"]
          ].map(([name,message,initial,color]) => (
            <div className="card" key={name}
              style={{display:"flex",alignItems:"center",gap:13}}>
              <div className="avatar" style={{background:color,margin:0}}>{initial}</div>
              <div>
                <b>{name}</b>
                <div className="muted smallText">{message}</div>
              </div>
              <span className="purple" style={{marginLeft:"auto"}}>›</span>
            </div>
          ))}
          <p className="muted smallText">Messaging is currently a visual demo.</p>
        </div>
        <BottomNav/>
      </>
    );
  }

  function Notifications() {
    return (
      <>
        <Header/>
        <div className="content">
          <h2 className="sectionTitle">Notifications</h2>
          <div className="card" style={{textAlign:"center",padding:"45px 20px"}}>
            <div style={{fontSize:42,color:"#B49AFF"}}>♧</div>
            <h3>Stay in the loop.</h3>
            <p className="muted" style={{fontSize:14,lineHeight:1.7}}>
              Your likes, comments, follows and other updates will appear here.
            </p>
            <span className="purple smallText">NOTIFICATIONS — COMING NEXT</span>
          </div>
        </div>
        <BottomNav/>
      </>
    );
  }

  function Profile() {
  const myPosts = posts.filter(post => post.name === "You");
  const savedPosts = posts.filter(post => saved.includes(post.id));

  const shareProfile = async () => {
    const profileUrl =
      window.location.origin + "/?user=" + encodeURIComponent(username);

    try {
      if (navigator.share) {
        await navigator.share({
          title: fullName + " on ZEVORA",
          text: "Connect with me on ZEVORA!",
          url: profileUrl
        });
      } else {
        await navigator.clipboard.writeText(profileUrl);
        alert("Profile link copied!");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        alert("Unable to share profile.");
      }
    }
  };

  const updatePhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert("Image must be smaller than 2 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => setProfileImage(reader.result);
    reader.readAsDataURL(file);
  };

  return (
    <>
      <Header />
      <div className="content">
        <h2 className="sectionTitle">Your Profile</h2>

        {editingProfile ? (
          <div className="card" style={{ padding: 20 }}>
            <h3>Edit Profile</h3>

            <div style={{ textAlign: "center", margin: "20px 0" }}>
              <div className="avatar" style={{
                width: 90,
                height: 90,
                fontSize: 34,
                margin: "auto",
                overflow: "hidden",
                background: "#7956C9"
              }}>
                {profileImage ? (
                  <img src={profileImage} alt="Profile" style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover"
                  }} />
                ) : username.charAt(0).toUpperCase()}
              </div>

              <label style={{
                display: "inline-block",
                marginTop: 12,
                color: "#B99AFF",
                cursor: "pointer"
              }}>
                Change Profile Photo
                <input
                  type="file"
                  accept="image/*"
                  onChange={updatePhoto}
                  style={{ display: "none" }}
                />
              </label>
            </div>

            <label>Full Name</label>
            <input
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              placeholder="Your full name"
              maxLength={40}
            />

            <label style={{ display: "block", marginTop: 15 }}>
              Username
            </label>
            <input
              value={username}
              onChange={e =>
                setUsername(e.target.value.replace(/[^a-zA-Z0-9_.]/g, ""))
              }
              placeholder="Your username"
              maxLength={25}
            />
                       <label style={{ display: "block", marginTop: 15 }}>
              Bio
            </label>

            <textarea
              value={bio}
              onChange={e => setBio(e.target.value)}
              placeholder="Write something about yourself..."
              maxLength={150}
              rows={4}
              style={{ width: "100%", boxSizing: "border-box" }}
            />

            <div className="muted smallText" style={{ textAlign: "right" }}>
              {bio.length}/150
            </div>

            <button
              className="primary"
              style={{ width: "100%", marginTop: 18 }}
              onClick={() => {
                if (!fullName.trim() || !username.trim()) {
                  alert("Name and username are required.");
                  return;
                }

                setFullName(fullName.trim());
                setUsername(username.trim());
                setEditingProfile(false);
              }}
            >
              Save Changes
            </button>

            <button
              className="outline"
              style={{ width: "100%", marginTop: 10 }}
              onClick={() => setEditingProfile(false)}
            >
              Cancel
            </button>
          </div>
        ) : (
          <>
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              marginTop: 20
            }}>
              <div className="avatar" style={{
                width: 82,
                height: 82,
                fontSize: 32,
                margin: 0,
                background: "#7956C9",
                overflow: "hidden"
              }}>
                {profileImage ? (
                  <img src={profileImage} alt="Your profile" style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover"
                  }} />
                ) : username.charAt(0).toUpperCase()}
              </div>

              <div>
                <h3 style={{ margin: "0 0 5px" }}>{fullName}</h3>
                <span className="muted smallText">@{username}</span>
              </div>
            </div>

            <p className="muted smallText" style={{ marginTop: 18 }}>
              {bio}
            </p>

            <div style={{
              display: "flex",
              gap: 10,
              margin: "20px 0"
            }}>
              <button
                className="primary"
                style={{ flex: 1 }}
                onClick={() => setEditingProfile(true)}
              >
                Edit Profile
              </button>

              <button
                className="outline"
                style={{ flex: 1 }}
                onClick={shareProfile}
              >
                Share Profile
              </button>
            </div> 
                        <div style={{
              display: "flex",
              justifyContent: "space-around",
              textAlign: "center",
              padding: "20px 0",
              borderTop: "1px solid #292530",
              borderBottom: "1px solid #292530"
            }}>
              <div>
                <b>{myPosts.length}</b>
                <div className="muted smallText">Posts</div>
              </div>

              <div>
                <b>0</b>
                <div className="muted smallText">Followers</div>
              </div>

              <div>
                <b>0</b>
                <div className="muted smallText">Following</div>
              </div>
            </div>

            <h3 style={{ marginTop: 25 }}>My Posts</h3>

            {myPosts.length === 0 ? (
              <div className="empty">
                Your posts will appear here.
              </div>
            ) : (
              myPosts.map(post => (
                <div className="card" key={post.id}>
                  <p>{post.caption}</p>
                  <span className="muted smallText">
                    {post.likes + (liked.includes(post.id) ? 1 : 0)} likes
                  </span>
                </div>
              ))
            )}

            <h3 style={{ marginTop: 28 }}>Saved Posts</h3>

            {savedPosts.length === 0 ? (
              <div className="empty" style={{ padding: 25 }}>
                Posts you save will appear here.
              </div>
            ) : (
              savedPosts.map(post => (
                <div className="card" key={post.id}>
                  <b>{post.name}</b>
                  <p>{post.caption}</p>
                  <button
                    className="textBtn smallText"
                    onClick={() => toggleSave(post.id)}
                  >
                    Remove from saved
                  </button>
                </div>
              ))
            )}

            <button
              className="outline"
              style={{ width: "100%", marginTop: 25 }}
              onClick={async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    return alert("Logout failed: " + error.message);
  }

  setPassword("");
  setLoginIdentity("");
  setWelcomeType("back");
  go("Welcome");
}}
            >
              Log Out
            </button>
          </>
        )}
      </div>

      <BottomNav />
    </>
  );
      }
  
  return (
    <div className="app">
      <style>{styles}</style>

      {page==="Welcome" && <Welcome/>}
      {page==="Login" && Login()}
      {page==="SignupMethod" && <SignupMethod/>}
      {page==="SignupContact" && SignupContact()}
      {page==="SignupOTP" && OTPPage()}
      {page==="EnterName" && EnterName()}
      {page==="ChooseUsername" && ChooseUsername()}
      {page==="ProfilePicture" && <ProfilePicture/>}
      {page==="CreatePassword" && CreatePassword()}
      {page==="ForgotContact" && <ForgotContact/>}
      {page==="ForgotOTP" && OTPPage()}
      {page==="ResetPassword" && ResetPassword()}
      {page==="Success" && <Success/>}
      {page==="Home" && <Home/>}
      {page==="Explore" && <Explore/>}
      {page==="Create" && <Create/>}
      {page==="Chat" && <Chat/>}
      {page==="Profile" && <Profile/>}
      {page==="Notifications" && <Notifications/>}
    </div>
  );
}
