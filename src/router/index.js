import { createRouter, createWebHistory } from "vue-router";
import { verifyToken } from "../utils/auth";

const routes = [
  {
    path: "/",
    redirect: "/login"
  },
  {
    path: "/login",
    name: "login",
    component: () => import("../views/Login.vue"),
    meta: {
      guestOnly: true
    }
  },
  {
    path: "/workspace",
    name: "workspace",
    component: () => import("../views/Workspace.vue"),
    meta: {
      requiresAuth: true
    }
  },
  {
    path: "/history",
    name: "history",
    component: () => import("../views/History.vue"),
    meta: {
      requiresAuth: true
    }
  },
  {
    path: "/:pathMatch(.*)*",
    redirect: "/login"
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return {
      top: 0
    };
  }
});

router.beforeEach(async (to) => {
  const token = localStorage.getItem("token");

  if (to.meta.requiresAuth) {
    const isValid = await verifyToken(token);

    if (!isValid) {
      return {
        path: "/login",
        query: {
          redirect: to.fullPath
        }
      };
    }

    return true;
  }

  if (to.meta.guestOnly && token) {
    const isValid = await verifyToken(token);

    if (isValid) {
      return {
        path: "/workspace"
      };
    }

    return {
      path: "/login",
    };
  }

  return true;
});

export default router;
