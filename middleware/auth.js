import jwt from "jsonwebtoken";

export const protect = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({
        error: "Unauthorized"
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    req.user = decoded;
    console.log("Decoded user:", req.user);

    next();
  } catch {
    return res.status(401).json({
      error: "Invalid token"
    });
  }
};

export const authorize =
  (...roles) =>
  (req, res, next) => {

    if (!roles.includes(req.user.role)) {
      console.warn(`User role ${req.user.role} is not authorized to access this route only ${roles} accesable`);
      return res.status(403).json({
        error: "Forbidden"
      });
    }

    next();
  };