import jwt from "jsonwebtoken";

export const verifyToken = (req, res, next) => {
  console.log("Incoming Headers:", req.headers); // <-- ADD THIS LINE

  const authHeader = req.headers.authorization || req.headers.Authorization;

  if (!authHeader) {
    console.log(" No Authorization header found");
    return res.status(401).json({ message: "No authorization header found" });
  }

  const token = authHeader.split(" ")[1];
  if (!token) {
    console.log(" No token provided");
    return res.status(401).json({ message: "No token provided" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    console.log(" Token verified for user:", decoded.userId);
    next();
  } catch (err) {
    console.log("❌ Invalid token:", err.message);
    res.status(403).json({ message: "Invalid or expired token" });
  }
};