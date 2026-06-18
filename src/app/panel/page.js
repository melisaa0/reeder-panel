"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createItem,
  deleteItem,
  getItems,
  isLoggedIn,
  logout,
  updateItem,
} from "@/lib/api";

const STATUS_OPTIONS = [
  "",
  "Good",
  "NG",
  "RMA NG",
  "Satış Depo",
  "Teşhir Depo",
];

function statusClassName(status) {
  if (status === "Good") {
    return "bg-green-50 text-green-700 border-green-200";
  }

  if (status === "NG" || status === "RMA NG") {
    return "bg-red-50 text-red-700 border-red-200";
  }

  if (status === "Satış Depo") {
    return "bg-blue-50 text-blue-700 border-blue-200";
  }

  return "bg-slate-50 text-slate-700 border-slate-200";
}

export default function PanelPage() {
  const router = useRouter();

  const [activeView, setActiveView] = useState("list");

  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [size] = useState(20);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [status, setStatus] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedItem, setSelectedItem] = useState(null);

  const [createForm, setCreateForm] = useState({
    item_code: "",
    display_name: "",
    status: "",
    available_qty: "",
    on_hand_qty: "",
    class_id: "",
    warehouse_id: "",
  });

  const [editForm, setEditForm] = useState({
    display_name: "",
    status: "",
    available_qty: "",
    on_hand_qty: "",
    class_id: "",
    warehouse_id: "",
  });

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getItems({
        page,
        size,
        status,
        search,
      });

      setItems(data.items || []);
      setPages(data.pages || 1);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err.message || "Ürünler yüklenemedi.");
    } finally {
      setLoading(false);
    }
  }, [page, size, status, search]);

  useEffect(() => {
    if (!isLoggedIn()) {
      router.push("/");
      return;
    }

    const timer = setTimeout(() => {
      loadItems();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadItems, router]);

  function openView(view) {
    setActiveView(view);
    setError("");
    setSuccess("");
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function handleStatusChange(e) {
    setStatus(e.target.value);
    setPage(1);
  }

  function clearFilters() {
    setStatus("");
    setSearchInput("");
    setSearch("");
    setPage(1);
  }

  function handleCreateChange(e) {
    const { name, value } = e.target;

    setCreateForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function handleEditChange(e) {
    const { name, value } = e.target;

    setEditForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  async function handleCreateItem(e) {
    e.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const createdCode = createForm.item_code.trim();

      await createItem({
        item_code: createdCode,
        display_name: createForm.display_name.trim(),
        status: createForm.status,
        available_qty: Number(createForm.available_qty),
        on_hand_qty: Number(createForm.on_hand_qty),
        class_id: Number(createForm.class_id),
        warehouse_id: Number(createForm.warehouse_id),
      });

      setSuccess("Ürün başarıyla oluşturuldu.");

      setCreateForm({
        item_code: "",
        display_name: "",
        status: "",
        available_qty: "",
        on_hand_qty: "",
        class_id: "",
        warehouse_id: "",
      });

      setSearchInput(createdCode);
      setSearch(createdCode);
      setStatus("");
      setPage(1);
      setActiveView("list");
    } catch (err) {
      setError(err.message || "Ürün oluşturulamadı.");
    } finally {
      setSaving(false);
    }
  }

  function selectItemForUpdate(item) {
    setSelectedItem(item);

    setEditForm({
      display_name: item.display_name || "",
      status: item.status || "",
      available_qty: item.available_qty ?? "",
      on_hand_qty: item.on_hand_qty ?? item.available_qty ?? "",
      class_id: item.item_class?.id || item.class_id || "",
      warehouse_id: item.warehouse?.id || item.warehouse_id || "",
    });

    setActiveView("update");
    setError("");
    setSuccess("");
  }

  async function handleUpdateItem(e) {
    e.preventDefault();

    if (!selectedItem) {
      setError("Güncellemek için önce listeden bir ürün seçmelisiniz.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await updateItem(selectedItem.id, {
        item_code: selectedItem.item_code,
        display_name: editForm.display_name.trim(),
        status: editForm.status,
        available_qty: Number(editForm.available_qty),
        on_hand_qty: Number(editForm.on_hand_qty),
        class_id: Number(editForm.class_id),
        warehouse_id: Number(editForm.warehouse_id),
      });

      setSuccess("Ürün başarıyla güncellendi.");
      setActiveView("list");
      await loadItems();
    } catch (err) {
      setError(err.message || "Ürün güncellenemedi.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteItem(item) {
    const approved = window.confirm(
      `${item.item_code} kodlu ürün silinmek isteniyor. Devam edilsin mi?`,
    );

    if (!approved) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await deleteItem(item.id);
      setSuccess("Ürün başarıyla silindi.");
      await loadItems();
    } catch (err) {
      setError(err.message || "Ürün silinemedi.");
    } finally {
      setSaving(false);
    }
  }

  function renderPagination() {
    return (
      <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 md:flex-row md:items-center md:justify-between">
        <button
          disabled={page <= 1 || loading}
          onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Önceki
        </button>

        <p className="text-center text-sm text-slate-600">
          Sayfa <span className="font-semibold">{page}</span> /{" "}
          <span className="font-semibold">{pages}</span>
        </p>

        <button
          disabled={page >= pages || loading}
          onClick={() => setPage((prev) => prev + 1)}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Sonraki
        </button>
      </div>
    );
  }

  function renderItemsTable({ mode = "list" } = {}) {
    return (
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-2 border-b border-slate-200 px-5 py-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {mode === "delete" ? "Silinebilir Ürünler" : "Ürün Listesi"}
            </h2>
          </div>

          {loading && (
            <span className="w-fit rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700">
              Yükleniyor...
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1120px] border-collapse text-left">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-5 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                  Ürün Kodu
                </th>
                <th className="px-5 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                  Ad
                </th>
                <th className="px-5 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                  Tür
                </th>
                <th className="px-5 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                  Depo
                </th>
                <th className="px-5 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                  Durum
                </th>
                <th className="px-5 py-3 text-right text-xs font-bold uppercase tracking-wide text-slate-500">
                  Adet
                </th>
                <th className="px-5 py-3 text-right text-xs font-bold uppercase tracking-wide text-slate-500">
                  İşlem
                </th>
              </tr>
            </thead>

            <tbody>
              {!loading && items.length === 0 && (
                <tr>
                  <td
                    colSpan="7"
                    className="px-5 py-10 text-center text-sm text-slate-500"
                  >
                    Kayıt bulunamadı.
                  </td>
                </tr>
              )}

              {items.map((item) => (
                <tr
                  key={item.id}
                  className="border-t border-slate-100 transition hover:bg-slate-50"
                >
                  <td className="px-5 py-4 text-sm font-semibold text-slate-900">
                    {item.item_code}
                  </td>

                  <td className="px-5 py-4 text-sm text-slate-700">
                    {item.display_name}
                  </td>

                  <td className="px-5 py-4 text-sm text-slate-700">
                    {item.item_class?.name || "-"}
                  </td>

                  <td className="px-5 py-4 text-sm text-slate-700">
                    {item.warehouse?.name || "-"}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${statusClassName(
                        item.status,
                      )}`}
                    >
                      {item.status || "-"}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-right text-sm font-semibold text-slate-900">
                    {item.available_qty}
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-2">
                      {mode !== "delete" && (
                        <button
                          onClick={() => selectItemForUpdate(item)}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                          Güncelle
                        </button>
                      )}

                      <button
                        onClick={() => handleDeleteItem(item)}
                        className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                      >
                        Sil
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {renderPagination()}
      </div>
    );
  }

  function renderFilters() {
    return (
      <div className="mb-5 rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">
            Listeleme Kriterleri
          </h2>
        </div>

        <div className="grid gap-3 lg:grid-cols-[1fr_220px_120px]">
          <form onSubmit={handleSearchSubmit} className="flex gap-3">
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Ürün kodu veya ürün adı"
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-100"
            />

            <button
              type="submit"
              className="rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700"
            >
              Ara
            </button>
          </form>

          <select
            value={status}
            onChange={handleStatusChange}
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-100"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option || "all"} value={option}>
                {option || "Tüm Durumlar"}
              </option>
            ))}
          </select>

          <button
            onClick={clearFilters}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Temizle
          </button>
        </div>
      </div>
    );
  }

  function renderCreateView() {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">Yeni Ürün Ekle</h2>
        </div>

        <form onSubmit={handleCreateItem} className="grid gap-3 lg:grid-cols-2">
          <input
            name="item_code"
            value={createForm.item_code}
            onChange={handleCreateChange}
            placeholder="Ürün kodu"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-100"
            required
          />

          <input
            name="display_name"
            value={createForm.display_name}
            onChange={handleCreateChange}
            placeholder="Ürün adı"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-100"
            required
          />

          <select
            name="status"
            value={createForm.status}
            onChange={handleCreateChange}
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-100"
            required
          >
            <option value="">Durum seçiniz</option>
            <option value="Good">Good</option>
            <option value="NG">NG</option>
            <option value="RMA NG">RMA NG</option>
            <option value="Satış Depo">Satış Depo</option>
            <option value="Teşhir Depo">Teşhir Depo</option>
          </select>

          <input
            name="available_qty"
            value={createForm.available_qty}
            onChange={handleCreateChange}
            type="number"
            min="0"
            placeholder="Kullanılabilir adet"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-100"
            required
          />

          <input
            name="on_hand_qty"
            value={createForm.on_hand_qty}
            onChange={handleCreateChange}
            type="number"
            min="0"
            placeholder="Eldeki adet"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-100"
            required
          />

          <input
            name="class_id"
            value={createForm.class_id}
            onChange={handleCreateChange}
            type="number"
            min="1"
            placeholder="Ürün sınıf ID"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-100"
            required
          />

          <input
            name="warehouse_id"
            value={createForm.warehouse_id}
            onChange={handleCreateChange}
            type="number"
            min="1"
            placeholder="Depo ID"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-100"
            required
          />

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Kaydediliyor..." : "Ürün Ekle"}
          </button>
        </form>
      </div>
    );
  }

  function renderUpdateView() {
    if (!selectedItem) {
      return (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <h2 className="text-lg font-bold text-slate-900">
            Güncellenecek ürün seçilmedi
          </h2>

          <button
            onClick={() => openView("list")}
            className="mt-5 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700"
          >
            Ürün Listesine Git
          </button>
        </div>
      );
    }

    return (
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">Ürün Güncelle</h2>

          <p className="text-sm text-slate-500">
            Seçili ürün:{" "}
            <span className="font-semibold text-slate-800">
              {selectedItem.item_code}
            </span>
          </p>
        </div>

        <form onSubmit={handleUpdateItem} className="grid gap-3 lg:grid-cols-2">
          <input
            value={selectedItem.item_code}
            disabled
            className="rounded-lg border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm text-slate-500"
          />

          <input
            name="display_name"
            value={editForm.display_name}
            onChange={handleEditChange}
            placeholder="Ürün adı"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-100"
            required
          />

          <select
            name="status"
            value={editForm.status}
            onChange={handleEditChange}
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-100"
            required
          >
            <option value="">Durum seçiniz</option>
            <option value="Good">Good</option>
            <option value="NG">NG</option>
            <option value="RMA NG">RMA NG</option>
            <option value="Satış Depo">Satış Depo</option>
            <option value="Teşhir Depo">Teşhir Depo</option>
          </select>

          <input
            name="available_qty"
            value={editForm.available_qty}
            onChange={handleEditChange}
            type="number"
            min="0"
            placeholder="Kullanılabilir adet"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-100"
            required
          />

          <input
            name="on_hand_qty"
            value={editForm.on_hand_qty}
            onChange={handleEditChange}
            type="number"
            min="0"
            placeholder="Eldeki adet"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-100"
            required
          />

          <input
            name="class_id"
            value={editForm.class_id}
            onChange={handleEditChange}
            type="number"
            min="1"
            placeholder="Ürün sınıf ID"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-100"
            required
          />

          <input
            name="warehouse_id"
            value={editForm.warehouse_id}
            onChange={handleEditChange}
            type="number"
            min="1"
            placeholder="Depo ID"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-green-600 focus:ring-2 focus:ring-green-100"
            required
          />

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => openView("list")}
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Vazgeç
            </button>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Kaydediliyor..." : "Kaydet"}
            </button>
          </div>
        </form>
      </div>
    );
  }

  function renderDeleteView() {
    return (
      <div>
        {renderFilters()}
        {renderItemsTable({ mode: "delete" })}
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 md:flex-row md:items-center md:justify-between md:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-32 items-center justify-center overflow-hidden rounded-lg bg-white">
              <img
                src="/Reeder_logo.png"
                alt="Reeder Logo"
                className="h-full w-full object-contain"
              />
            </div>

            <div>
              <h1 className="text-xl font-bold text-slate-900">
                Reeder Stok Paneli
              </h1>
            </div>
          </div>

          <button
            onClick={logout}
            className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700"
          >
            Çıkış Yap
          </button>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl gap-5 px-4 py-6 md:px-6 lg:grid-cols-[1fr_250px]">
        <div>
          <div className="mb-5 grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-sm font-medium text-slate-500">Toplam Kayıt</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{total}</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-sm font-medium text-slate-500">Aktif Sayfa</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {page} / {pages}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-sm font-medium text-slate-500">
                Sayfadaki Kayıt
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {items.length}
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              {success}
            </div>
          )}

          {activeView === "list" && (
            <>
              {renderFilters()}
              {renderItemsTable({ mode: "list" })}
            </>
          )}

          {activeView === "create" && renderCreateView()}
          {activeView === "update" && renderUpdateView()}
          {activeView === "delete" && renderDeleteView()}
        </div>

        <aside className="order-first lg:order-last">
          <div className="sticky top-5 rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">
              Sayfa Geçişleri
            </h2>

            <div className="space-y-2">
              <button
                onClick={() => openView("list")}
                className={`w-full rounded-lg px-4 py-3 text-left text-sm font-semibold transition ${
                  activeView === "list"
                    ? "bg-green-600 text-white"
                    : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                Ürün Listesi
              </button>

              <button
                onClick={() => openView("create")}
                className={`w-full rounded-lg px-4 py-3 text-left text-sm font-semibold transition ${
                  activeView === "create"
                    ? "bg-green-600 text-white"
                    : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                Yeni Ürün Ekle
              </button>

              <button
                onClick={() => openView("update")}
                className={`w-full rounded-lg px-4 py-3 text-left text-sm font-semibold transition ${
                  activeView === "update"
                    ? "bg-green-600 text-white"
                    : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                Ürün Güncelle
              </button>

              <button
                onClick={() => openView("delete")}
                className={`w-full rounded-lg px-4 py-3 text-left text-sm font-semibold transition ${
                  activeView === "delete"
                    ? "bg-red-600 text-white"
                    : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                Ürün Sil
              </button>
            </div>
          </div>
        </aside>
      </section>
    </main>
  );
}
