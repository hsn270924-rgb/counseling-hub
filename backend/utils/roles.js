export const getRoleName = (user) => {
  if (!user) return "";
  if (typeof user.role === "string") return user.role;
  return user.role_id?.name || "";
};

export const isAdmin = (user) => {
  const role = getRoleName(user);
  return role === "admin" || role === "administrator";
};
