export async function onRequestPost(context) {
    const db = context.env.DB_SITE;
    
    try {
        const body = await context.request.json();
        const { action } = body;

        // Login Flow
        if (action === 'login') {
            const { user, pass } = body;
            let savedPass = await db.get("admin_password");
            let isFirstLogin = false;
            
            // Senha padrão inicial (hardcoded por segurança do primeiro setup)
            if (!savedPass) {
                savedPass = "349499";
                isFirstLogin = true;
            }

            // Validação simples (User Fixo + Senha DB)
            if (user === "micaelnildo" && pass === savedPass) {
                // Gerar Token criptografado simulado seguro (Base64 + HashTimestamp)
                const token = "nx_" + btoa(Date.now().toString() + Math.random().toString());
                // Armazenar sessão com TTL de 8 horas (28800 segundos) - Mais Seguro
                await db.put("session_" + token, "active", { expirationTtl: 28800 });
                
                return new Response(JSON.stringify({ success: true, token, firstLogin: isFirstLogin }), {
                    headers: { 'Content-Type': 'application/json' }
                });
            }
            return new Response(JSON.stringify({ error: "Credenciais recusadas" }), { status: 401 });
        }
        
        // Mudar Senha Flow
        if (action === 'change_password') {
            const authHeader = context.request.headers.get('Authorization');
            if (!authHeader || !authHeader.startsWith('Bearer ')) return new Response("Não autorizado", { status: 401 });
            
            const token = authHeader.split(' ')[1];
            const sessionActive = await db.get("session_" + token);
            if (!sessionActive) return new Response("Sessão inválida", { status: 401 });
            
            const { newPass } = body;
            if (!newPass || newPass.length < 8) return new Response("Senha fraca", { status: 400 });
            
            await db.put("admin_password", newPass);
            return new Response(JSON.stringify({ success: true }), { headers: { 'Content-Type': 'application/json' } });
        }

        return new Response("Ação inválida", { status: 400 });
    } catch (e) {
        return new Response(JSON.stringify({ error: "Erro interno do servidor backend" }), { status: 500 });
    }
}
