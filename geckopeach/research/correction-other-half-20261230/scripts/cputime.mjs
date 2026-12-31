performance.now = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000 }
