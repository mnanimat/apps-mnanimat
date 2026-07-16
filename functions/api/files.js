export async function onRequestGet(context) {
    const db = context.env.DB_SITE;
    const data = await db.get("public_files_v2");
    const files = data ? JSON.parse(data) : [];
    
    return new Response(JSON.stringify(files), {
        headers: { 'Content-Type': 'application/json' }
    });
}

// Helper para validar token
async function checkAuth(context) {
    const authHeader = context.request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
    const token = authHeader.split(' ')[1];
    const session = await context.env.DB_SITE.get("session_" + token);
    return !!session;
}

export async function onRequestPost(context) {
    const isAuth = await checkAuth(context);
    if (!isAuth) return new Response("Sessão restrita expirada", { status: 401 });

    try {
        const newFile = await context.request.json();
        const db = context.env.DB_SITE;
        
        const data = await db.get("public_files_v2");
        let files = data ? JSON.parse(data) : [];
        
        files.unshift({
            id: Date.now(),
            name: newFile.name,
            url: newFile.url,
            license: newFile.license,
            desc: newFile.desc || '',
            date: new Date().toISOString()
        });
        
        await db.put("public_files_v2", JSON.stringify(files));
        return new Response(JSON.stringify({ success: true }), { headers: { 'Content-Type': 'application/json' } });
    } catch (e) {
        return new Response("Falha na Inserção DB", { status: 500 });
    }
}

export async function onRequestDelete(context) {
    const isAuth = await checkAuth(context);
    if (!isAuth) return new Response("Sessão restrita expirada", { status: 401 });

    try {
        const body = await context.request.json();
        const idToDelete = body.id;
        
        const db = context.env.DB_SITE;
        const data = await db.get("public_files_v2");
        if(!data) return new Response("Sem arquivos", { status: 404 });
        
        let files = JSON.parse(data);
        files = files.filter(f => f.id !== idToDelete);
        
        await db.put("public_files_v2", JSON.stringify(files));
        return new Response(JSON.stringify({ success: true }), { headers: { 'Content-Type': 'application/json' } });
    } catch (e) {
        return new Response("Falha na Exclusão DB", { status: 500 });
    }
}
