export const downloadFile = (name: string, text: string, type: string) => {
    const url = URL.createObjectURL(new Blob([text], { type }));
    Object.assign(document.createElement('a'), { href: url, download: name }).click();
    URL.revokeObjectURL(url);
};

export const downloadJson = (name: string, content: unknown) => downloadFile(name, JSON.stringify(content, null, 2), 'application/json');
