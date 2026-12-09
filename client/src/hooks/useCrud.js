import { useState, useCallback } from "react";

export function useCrud({ fetchItems, addItem, updateItem, deleteItem }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);

  const loadData = useCallback(
    async (params = {}) => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetchItems(params);
        setItems(response.data);
      } catch (err) {
        setError(
          err.response?.data?.error ||
            "Не удалось загрузить данные с сервера. Проверьте подключение.",
        );
      } finally {
        setLoading(false);
      }
    },
    [fetchItems],
  );

  const create = async (newItemData) => {
    setActionError(null);
    const tempId = `temp-${Date.now()}`;
    const optimisticItem = { id: tempId, responses: [], ...newItemData };
    setItems((prev) => [optimisticItem, ...prev]);

    try {
      const response = await addItem(newItemData);
      const realItem = response.data;
      setItems((prev) =>
        prev.map((item) => (item.id === tempId ? realItem : item)),
      );
      return true;
    } catch (err) {
      setItems((prev) => prev.filter((item) => item.id !== tempId));
      setActionError(err.response?.data?.error || "Ошибка при добавлении записи.");
      return false;
    }
  };

  const update = async (id, updatedFields) => {
    setActionError(null);
    const originalItems = [...items];
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, ...updatedFields } : item,
      ),
    );

    try {
      const response = await updateItem(id, updatedFields);
      setItems((prev) =>
        prev.map((item) => (item.id === id ? response.data : item)),
      );
      return true;
    } catch (err) {
      setItems(originalItems);
      setActionError(err.response?.data?.error || "Ошибка при сохранении изменений.");
      return false;
    }
  };

  const remove = async (id) => {
    setActionError(null);
    const originalItems = [...items];
    setItems((prev) => prev.filter((item) => item.id !== id));

    try {
      await deleteItem(id);
      return true;
    } catch (err) {
      setItems(originalItems);
      setActionError(err.response?.data?.error || "Ошибка при удалении.");
      return false;
    }
  };

  return {
    items,
    setItems,
    loading,
    error,
    actionError,
    setActionError,
    create,
    update,
    remove,
    reload: loadData,
  };
}
