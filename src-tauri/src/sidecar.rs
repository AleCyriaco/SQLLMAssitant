use std::process::{Child, Command};

/// Manages the lifecycle of the Java sidecar process.
pub struct SidecarManager {
    process: Option<Child>,
}

impl SidecarManager {
    pub fn new() -> Self {
        Self { process: None }
    }

    /// Spawn the Java sidecar JAR on the given port.
    pub fn start(&mut self, java_path: &str, jar_path: &str, port: u16) -> Result<(), String> {
        if self.process.is_some() {
            return Err("Sidecar is already running".to_string());
        }

        let child = Command::new(java_path)
            .arg("-jar")
            .arg(jar_path)
            .arg("--server.port")
            .arg(port.to_string())
            .spawn()
            .map_err(|e| format!("Failed to start sidecar: {}", e))?;

        self.process = Some(child);
        Ok(())
    }

    /// Kill the running sidecar process if any.
    pub fn stop(&mut self) -> Result<(), String> {
        if let Some(mut child) = self.process.take() {
            child
                .kill()
                .map_err(|e| format!("Failed to kill sidecar: {}", e))?;
            child
                .wait()
                .map_err(|e| format!("Failed to wait on sidecar: {}", e))?;
        }
        Ok(())
    }

    /// Check whether the sidecar is responding on its health endpoint.
    /// Uses a simple blocking TCP connection + minimal HTTP request to avoid
    /// pulling in a full HTTP client dependency.
    pub fn health_check(port: u16) -> bool {
        use std::io::{Read, Write};
        use std::net::TcpStream;
        use std::time::Duration;

        let addr = format!("127.0.0.1:{}", port);
        let stream = TcpStream::connect_timeout(
            &addr.parse().unwrap(),
            Duration::from_secs(2),
        );

        match stream {
            Ok(mut s) => {
                s.set_read_timeout(Some(Duration::from_secs(2))).ok();
                s.set_write_timeout(Some(Duration::from_secs(2))).ok();

                let request = format!(
                    "GET /health HTTP/1.1\r\nHost: 127.0.0.1:{}\r\nConnection: close\r\n\r\n",
                    port
                );
                if s.write_all(request.as_bytes()).is_err() {
                    return false;
                }

                let mut response = String::new();
                if s.read_to_string(&mut response).is_err() {
                    return false;
                }

                response.contains("200 OK") || response.contains("200")
            }
            Err(_) => false,
        }
    }
}

impl Drop for SidecarManager {
    fn drop(&mut self) {
        // Best-effort cleanup
        let _ = self.stop();
    }
}
