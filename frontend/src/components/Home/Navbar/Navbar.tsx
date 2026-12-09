import { API_URL } from "../../../api/apiUrl";
import { logoutPasswordSession } from "../../Auth/Functions/AuthFunctions";
import { indigo } from "@mui/material/colors";
import { Link } from "react-router";
import { useState } from "react";
import React from "react";
import Avatar from "@mui/material/Avatar";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import SatelliteAltIcon from "@mui/icons-material/SatelliteAlt";
import AccountCircle from "@mui/icons-material/AccountCircle";

// Types
export type AuthStatus = "checking" | "signedIn" | "signedOut" | "checkFailed";

type NavbarProps = {
  authStatus: AuthStatus;
  onRetry: () => void;
  googleUserPhoto: string | null;
  token: string | null;
  setToken: React.Dispatch<React.SetStateAction<string | null>>;
  setTokenExpired: React.Dispatch<React.SetStateAction<boolean | null>>;
  onGoogleLogout: () => void;
};

export default function Navbar({
  authStatus,
  onRetry,
  googleUserPhoto,
  token,
  setToken,
  setTokenExpired,
  onGoogleLogout,
}: NavbarProps) {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const logOutUser = async () => {
    if (!token) {
      await deleteCookie();
      return;
    }

    try {
      const cleared = await logoutPasswordSession(token);
      if (cleared) {
        setToken(null);
        setTokenExpired(true);
      }
      handleClose();
    } catch {
      window.alert("Could not sign out. Please try again.");
    }
  };

  async function deleteCookie() {
    const endpoint = `${API_URL}/auth/google/logout`;
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "include",
      });

      if (response.status !== 204) {
        throw new Error(`Logout failed (${response.status})`);
      }

      handleClose();
      onGoogleLogout();
    } catch (error) {
      console.error("Could not log uot of CivicLens", error);
    }
  }

  return (
    <>
      <Box sx={{ flexGrow: 1 }}>
        <AppBar position="static">
          <Toolbar sx={{ justifyContent: "space-between" }} disableGutters>
            <Stack direction="row" sx={{ alignItems: "center" }}>
              {/* For md screens */}
              <SatelliteAltIcon
                sx={{ display: { xs: "none", md: "flex" }, ml: 2, mr: 1 }}
              />
              <Typography
                variant="h5"
                noWrap
                component="a"
                href="#app-bar"
                sx={{
                  display: { xs: "none", md: "flex" },
                  fontFamily: "monospace",
                  fontWeight: 700,
                  letterSpacing: ".2rem",
                  color: "inherit",
                  textDecoration: "none",
                }}
              >
                civic-lens
              </Typography>

              {/* For xs screens */}
              <SatelliteAltIcon
                sx={{ display: { xs: "flex", md: "none" }, ml: 1, mr: 1 }}
              />
              <Typography
                variant="h6"
                noWrap
                component="a"
                href="#app-bar-with-responsive-menu"
                sx={{
                  mr: 2,
                  display: { xs: "flex", md: "none" },
                  flexGrow: 1,
                  fontFamily: "monospace",
                  fontWeight: 700,
                  letterSpacing: ".18rem",
                  color: "inherit",
                  textDecoration: "none",
                }}
              >
                civic-lens
              </Typography>
            </Stack>

            {/* Auth buttons */}
            <Stack
              direction="row"
              spacing={{ xs: 1, sm: 2 }}
              sx={{
                mr: { xs: 0.8, sm: 2 },
              }}
            >
              {authStatus === "checkFailed" && (
                <Button
                  color="inherit"
                  onClick={onRetry}
                  aria-label="Retry sign-in check"
                >
                  Retry
                </Button>
              )}
              {authStatus === "signedOut" && (
                <>
                  <Button
                    component={Link}
                    to="/auth/register"
                    variant="contained"
                    sx={{
                      backgroundColor: indigo[50],
                      color: indigo[900],
                      textTransform: "none",
                      fontSize: { xs: "0.7rem", sm: ".875rem" },
                      px: { xs: 1, sm: 2 },
                      py: { xs: 0.5, sm: 0.75 },
                      whiteSpace: "nowrap",
                    }}
                  >
                    Sign-up
                  </Button>
                  <Button
                    component={Link}
                    to="/auth/login"
                    variant="contained"
                    sx={{
                      backgroundColor: indigo[50],
                      color: indigo[900],
                      textTransform: "none",
                      fontSize: { xs: "0.7rem", sm: ".875rem" },
                      px: { xs: 1, sm: 2 },
                      py: { xs: 0.5, sm: 0.75 },
                      whiteSpace: "nowrap",
                    }}
                  >
                    Log-in
                  </Button>
                </>
              )}
              {authStatus === "signedIn" && (
                <>
                  <IconButton
                    size="large"
                    aria-label="account of current user"
                    aria-controls="menu-appbar"
                    aria-haspopup="true"
                    onClick={handleMenu}
                    color="inherit"
                  >
                    {googleUserPhoto && (
                      <Avatar
                        alt="Remy Sharp"
                        src={googleUserPhoto}
                        sx={{ width: 40, height: 40 }}
                      />
                    )}
                    {!googleUserPhoto && <AccountCircle />}
                  </IconButton>
                  <Menu
                    id="menu-appbar"
                    anchorEl={anchorEl}
                    anchorOrigin={{
                      vertical: "bottom",
                      horizontal: "right",
                    }}
                    keepMounted
                    transformOrigin={{
                      vertical: "top",
                      horizontal: "left",
                    }}
                    open={Boolean(anchorEl)}
                    onClose={handleClose}
                  >
                    <MenuItem onClick={logOutUser}>Log-out</MenuItem>
                  </Menu>
                </>
              )}
            </Stack>
          </Toolbar>
        </AppBar>
      </Box>
    </>
  );
}
