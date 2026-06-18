function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("access_token");
}

async function parseResponse(res) {
  const text = await res.text();

  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text);
  } catch {
    return {
      detail: text,
    };
  }
}

function getErrorMessage(data, fallbackMessage) {
  const detail =
    typeof data?.detail === "string"
      ? data.detail
      : data?.detail
      ? JSON.stringify(data.detail)
      : "";

  const error =
    typeof data?.error === "string"
      ? data.error
      : data?.error
      ? JSON.stringify(data.error)
      : "";

  const fullMessage = `${detail} ${error}`.trim();

  if (
    fullMessage.includes("FortiGuard") ||
    fullMessage.includes("Web Filter") ||
    fullMessage.includes("Web Page Blocked") ||
    fullMessage.includes("<!DOCTYPE html>")
  ) {
    return "API adresine erişim ağ güvenliği tarafından engellendi. Lütfen farklı bir internet ağı veya mobil hotspot ile tekrar deneyin.";
  }

  if (
    fullMessage.includes("Incorrect username or password") ||
    fullMessage.includes("Invalid credentials") ||
    fullMessage.includes("Kullanıcı adı veya şifre")
  ) {
    return "Kullanıcı adı veya şifre hatalı.";
  }

  return detail || error || fallbackMessage;
}

export async function login(username, password) {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      username: username.trim(),
      password: password.trim(),
    }),
  });

  const data = await parseResponse(res);

  if (!res.ok) {
    throw new Error(getErrorMessage(data, "Giriş başarısız."));
  }

  if (!data.access_token) {
    throw new Error(
      "Giriş başarılı görünüyor fakat access_token alınamadı. API yanıtı beklenen formatta değil."
    );
  }

  localStorage.setItem("access_token", data.access_token);

  if (data.refresh_token) {
    localStorage.setItem("refresh_token", data.refresh_token);
  }

  return data;
}

export async function getItems({
  page = 1,
  size = 20,
  status = "",
  search = "",
}) {
  const token = getToken();

  const params = new URLSearchParams();
  params.set("page", page);
  params.set("size", size);

  if (status) params.set("status", status);
  if (search) params.set("search", search);

  const res = await fetch(`/api/items?${params.toString()}`, {
    headers: {
      Authorization: token ? `Bearer ${token}` : "",
    },
  });

  const data = await parseResponse(res);

  if (res.status === 401) {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    window.location.href = "/";
    throw new Error("Oturum süresi doldu. Lütfen tekrar giriş yapın.");
  }

  if (!res.ok) {
    throw new Error(getErrorMessage(data, "Ürünler alınamadı."));
  }

  return data;
}

export async function createItem(itemData) {
  const token = getToken();

  const res = await fetch("/api/items", {
    method: "POST",
    headers: {
      Authorization: token ? `Bearer ${token}` : "",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(itemData),
  });

  const data = await parseResponse(res);

  if (res.status === 401) {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    window.location.href = "/";
    throw new Error("Oturum süresi doldu. Lütfen tekrar giriş yapın.");
  }

  if (res.status === 403) {
    throw new Error("Ürün oluşturmak için yetkiniz bulunmuyor.");
  }

  if (!res.ok) {
    throw new Error(getErrorMessage(data, "Ürün oluşturulamadı."));
  }

  return data;
}

export async function updateItem(itemId, itemData) {
  const token = getToken();

  const res = await fetch(`/api/items/${itemId}`, {
    method: "PUT",
    headers: {
      Authorization: token ? `Bearer ${token}` : "",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(itemData),
  });

  const data = await parseResponse(res);

  if (res.status === 401) {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    window.location.href = "/";
    throw new Error("Oturum süresi doldu. Lütfen tekrar giriş yapın.");
  }

  if (res.status === 403) {
    throw new Error("Ürün güncellemek için yetkiniz bulunmuyor.");
  }

  if (!res.ok) {
    throw new Error(getErrorMessage(data, "Ürün güncellenemedi."));
  }

  return data;
}

export async function deleteItem(itemId) {
  const token = getToken();

  const res = await fetch(`/api/items/${itemId}`, {
    method: "DELETE",
    headers: {
      Authorization: token ? `Bearer ${token}` : "",
    },
  });

  if (res.status === 204) {
    return true;
  }

  const data = await parseResponse(res);

  if (res.status === 401) {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    window.location.href = "/";
    throw new Error("Oturum süresi doldu. Lütfen tekrar giriş yapın.");
  }

  if (res.status === 403) {
    throw new Error("Ürün silme işlemi için admin yetkisi gerekir.");
  }

  if (!res.ok) {
    throw new Error(getErrorMessage(data, "Ürün silinemedi."));
  }

  return true;
}

export function logout() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
  window.location.href = "/";
}

export function isLoggedIn() {
  return Boolean(getToken());
}
