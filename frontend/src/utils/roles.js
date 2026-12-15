export const getRole = (user) => user?.role || user?.role_id?.name || "";

export const isAdmin = (user) => {
  const role = getRole(user);
  return role === "admin" || role === "administrator";
};

export const homePathForUser = (user) => {
  const role = getRole(user);
  if (role === "admin" || role === "administrator") return "/admin";
  if (role === "counselor") return "/counselor";
  if (role === "user") return "/dashboard";
  return "/messages";
};
