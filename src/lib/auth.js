// src/utils/auth.js

export const getUser = () => {
  try {
    return JSON.parse(
      localStorage.getItem("pharmashield_user")
    );
  } catch {
    return null;
  }
};

export const hasRole = (...roles) => {
  const user = getUser();

  if (!user) return false;

  return roles.includes(user.role);
};