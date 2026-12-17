import os
import json
import html
import requests
from bs4 import BeautifulSoup
from datetime import datetime

# Path konfigurasi dan data state
CONFIG_URLS_PATH = os.path.join("config", "urls.json")
DATA_LAST_SEEN_PATH = os.path.join("data", "last_seen.json")

def load_json(path, default=None):
    if default is None:
        default = {}
    if not os.path.exists(path):
        return default
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception as e:
        print(f"Gagal membaca {path}: {e}")
        return default

def save_json(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

def simplify_error_message(err_str):
    if "403" in err_str:
        return "Akses ditolak / 403 — cek manual"
    elif "NameResolutionError" in err_str or "Failed to resolve" in err_str or "getaddrinfo failed" in err_str:
        return "Domain gagal dimuat — cek manual"
    elif "Timeout" in err_str or "timed out" in err_str:
        return "Server lambat (Timeout) — cek manual"
    else:
        return "Server tidak merespons — cek manual"

def send_telegram_message(message):
    token = os.environ.get("TELEGRAM_BOT_TOKEN")
    chat_id = os.environ.get("TELEGRAM_CHAT_ID")
    
    if not token or not chat_id:
        print("Peringatan: TELEGRAM_BOT_TOKEN atau TELEGRAM_CHAT_ID belum diatur pada environment variables.")
        print("Pesan yang akan dikirim:\n")
        print(message)
        return False
    
    url = f"https://api.telegram.org/bot{token}/sendMessage"
    payload = {
        "chat_id": chat_id,
        "text": message,
        "parse_mode": "HTML",
        "disable_web_page_preview": True
    }
    
    try:
        response = requests.post(url, json=payload, timeout=10)
        result = response.json()
        if result.get("ok"):
            print("Pesan Telegram berhasil dikirim.")
            return True
        else:
            print(f"Gagal mengirim pesan Telegram: {result}")
            return False
    except Exception as e:
        print(f"Exception saat mengirim pesan Telegram: {e}")
        return False

def scrape_portal(portal):
    name = portal.get("name")
    url = portal.get("url")
    selector = portal.get("selector")
    
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AdkesmaBot/1.0"
    }
    
    try:
        response = requests.get(url, headers=headers, timeout=15)
        if response.status_code != 200:
            return {
                "status": "error",
                "message": simplify_error_message(f"HTTP Status: {response.status_code}")
            }
        
        soup = BeautifulSoup(response.text, "html.parser")
        
        # Coba ekstrak menggunakan selector yang diberikan
        elements = soup.select(selector)
        
        # Jika tidak ketemu dengan selector spesifik, coba fallback umum
        if not elements:
            for fallback in ["h2 a", "h3 a", ".post-title a", ".entry-title a", "a"]:
                elements = soup.select(fallback)
                if elements:
                    break
        
        if not elements:
            return {
                "status": "error",
                "message": "Struktur HTML berubah — cek manual"
            }
        
        # Ambil elemen pertama yang valid (memiliki teks dan href)
        latest_title = ""
        latest_link = ""
        
        for el in elements:
            title = el.get_text(strip=True)
            link = el.get("href", "")
            if title and len(title) > 3:
                latest_title = title
                # Tangani relative URL
                if link and not link.startswith("http"):
                    base_url_parsed = requests.utils.urlparse(url)
                    base_domain = f"{base_url_parsed.scheme}://{base_url_parsed.netloc}"
                    if link.startswith("/"):
                        latest_link = base_domain + link
                    else:
                        latest_link = base_domain + "/" + link
                else:
                    latest_link = link
                break
                
        if not latest_title:
            return {
                "status": "error",
                "message": "Gagal mengekstrak judul pengumuman yang valid"
            }
            
        return {
            "status": "success",
            "title": latest_title,
            "link": latest_link if latest_link else url
        }
        
    except requests.exceptions.Timeout:
        return {
            "status": "error",
            "message": simplify_error_message("Timeout")
        }
    except Exception as e:
        return {
            "status": "error",
            "message": simplify_error_message(str(e))
        }

def main():
    urls_data = load_json(CONFIG_URLS_PATH, default=[])
    last_seen = load_json(DATA_LAST_SEEN_PATH, default={})
    
    active_portals = [p for p in urls_data if p.get("active", True)]
    
    if not active_portals:
        print("Tidak ada portal aktif yang dipantau.")
        return

    now = datetime.now()
    # Format tanggal: DD MMM YYYY (misal: 29 Nov 2026)
    months_id = {
        1: "Jan", 2: "Feb", 3: "Mar", 4: "Apr", 5: "Mei", 6: "Jun",
        7: "Jul", 8: "Ags", 9: "Sep", 10: "Okt", 11: "Nov", 12: "Des"
    }
    date_str = f"{now.day:02d} {months_id.get(now.month, 'Jan')} {now.year}"
    time_str = now.strftime("%H:%M")
    
    portal_blocks = []
    
    state_updated = False
    new_last_seen = last_seen.copy()
    
    for idx, portal in enumerate(active_portals, 1):
        pid = portal.get("id")
        name = html.escape(portal.get("name"))
        url = portal.get("url")
        
        print(f"Memeriksa {portal.get('name')} ({url})...")
        result = scrape_portal(portal)
        
        if result["status"] == "error":
            err_msg = html.escape(result["message"])
            block = (
                f"<b>{idx}. {name}</b>\n"
                f"Status: ⚠️ <i>{err_msg}</i>\n"
                f"Link: <a href=\"{url}\">{url}</a>"
            )
            portal_blocks.append(block)
        else:
            current_title = html.escape(result["title"])
            current_link = result["link"]
            previous_title = last_seen.get(pid)
            
            if previous_title is None:
                new_last_seen[pid] = result["title"] # simpan raw title di state
                state_updated = True
                block = (
                    f"<b>{idx}. {name}</b>\n"
                    f"Status: 🆕 <b>INFORMASI TERBARU (Inisialisasi)</b>\n"
                    f"Info: {current_title}\n"
                    f"Link: <a href=\"{current_link}\">{current_link}</a>"
                )
                portal_blocks.append(block)
            elif previous_title != result["title"]:
                new_last_seen[pid] = result["title"]
                state_updated = True
                block = (
                    f"<b>{idx}. {name}</b>\n"
                    f"Status: 🆕 <b>ADA INFO BARU!</b>\n"
                    f"Info: {current_title}\n"
                    f"Link: <a href=\"{current_link}\">{current_link}</a>"
                )
                portal_blocks.append(block)
            else:
                block = (
                    f"<b>{idx}. {name}</b>\n"
                    f"Status: ➖ Tidak ada perubahan info.\n"
                    f"Info Terakhir: {current_title}\n"
                    f"Link: <a href=\"{current_link}\">{current_link}</a>"
                )
                portal_blocks.append(block)
                
    daftar_item_portal = "\n\n".join(portal_blocks)
    
    final_message = (
        f"🔔 <b>REMINDER CEK INFO ADKESMA</b>\n"
        f"🗓 {date_str} • ⏰ {time_str} WIB\n"
        f"────────────────────\n\n"
        f"{daftar_item_portal}\n\n"
        f"────────────────────\n"
        f"📌 <i>Segera tindak lanjuti jika terdapat informasi penting untuk mahasiswa FTI.</i>"
    )
    
    print("\n--- LAPORAN HASIL PEMERIKSAAN ---")
    print(final_message)
    print("--------------------------------\n")
    
    # Kirim ke Telegram
    send_telegram_message(final_message)
    
    # Simpan state baru jika ada perubahan
    if state_updated:
        save_json(DATA_LAST_SEEN_PATH, new_last_seen)
        print("File last_seen.json berhasil diperbarui.")

if __name__ == "__main__":
    main()
