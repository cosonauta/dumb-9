function request(operation) {
  return new Promise((resolve, reject) => {
    operation.onsuccess = () => resolve(operation.result);
    operation.onerror = () => reject(operation.error);
  });
}

export async function openStorage() {
  const opening = indexedDB.open('dumb-9', 2);
  opening.onupgradeneeded = () => {
    const db = opening.result;
    if (!db.objectStoreNames.contains('library')) {
      const store = db.createObjectStore('library', { keyPath: 'id' });
      store.createIndex('name', 'name', { unique: true });
    }
    db.createObjectStore('sources', { keyPath: 'url' });
    db.createObjectStore('editions');
  };
  const db = await request(opening);
  db.onversionchange = () => db.close();
  return {
    read: () => request(db.transaction('library').objectStore('library').getAll()),
    sources: () => request(db.transaction('sources').objectStore('sources').getAll()),
    edition: key => request(db.transaction('editions').objectStore('editions').get(key)),
    cache: (key, data) => request(db.transaction('editions', 'readwrite').objectStore('editions').put(data, key)),
    updateSource(url, source, invalidate, embedded = []) {
      return new Promise((resolve, reject) => {
        const tx = db.transaction(['sources', 'editions'], 'readwrite');
        tx.oncomplete = resolve;
        tx.onabort = () => reject(tx.error ?? Error('Could not save repository.'));
        const sources = tx.objectStore('sources');
        if (source) sources.put(source);
        else sources.delete(url);
        const editions = tx.objectStore('editions');
        if (invalidate) editions.delete(IDBKeyRange.bound(`${url}#`, `${url}#\uffff`));
        for (const [key, data] of embedded) editions.put(data, `${url}#${key}`);
      });
    },
    write(records) {
      // Check revisions and commit the entire import in one transaction.
      return new Promise((resolve, reject) => {
        const tx = db.transaction('library', 'readwrite');
        const store = tx.objectStore('library');
        tx.oncomplete = resolve;
        tx.onabort = () => reject(tx.error ?? Error('Catalog changed in another tab. Reload and retry.'));
        for (const record of records) {
          const current = store.get(record.id);
          current.onsuccess = () => {
            if ((current.result?.revision ?? 0) + 1 !== record.revision) {
              tx.abort();
              return;
            }
            store.put(record);
          };
        }
      });
    },
  };
}
