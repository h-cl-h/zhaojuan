import Foundation
import Security

// Same service and record format as the macOS portable launcher. There is no UI read operation.
struct ReviewKeys {
    struct Record: Codable {
        let provider: String
        let base: String
        let key: String
    }
    private let service: String
    init(test: Bool) {
        service = "cn.zhaojuan.LocalNovel.api" + (test ? ".test" : "")
    }
    private let unavailable = CloudError("无法访问系统钥匙串，请解锁或允许照卷访问后重试。")
    private func query(_ id: String) throws -> [String: Any] {
        guard let uuid = UUID(uuidString: id), uuid.uuidString.lowercased() == id else {
            throw CloudError("密钥编号无效。")
        }
        return [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: service,
                kSecAttrAccount as String: id]
    }
    func create(_ text: String) throws -> String {
        guard text.utf8.count < 16000, let record = try? JSONDecoder().decode(Record.self, from: Data(text.utf8)),
              !record.key.isEmpty, record.key.utf8.count <= 4096, record.key.utf8.allSatisfy({ (33...126).contains($0) }),
              record.base.utf8.count <= 1600,
              record.provider == "compatible" || (record.provider == "deepseek" && record.base == "https://api.deepseek.com")
        else { throw CloudError("请检查接口地址和 API Key。") }
        _ = try chatURL(record.base)
        let id = UUID().uuidString.lowercased()
        var item = try query(id)
        item[kSecValueData as String] = try JSONEncoder().encode(record).base64EncodedData()
        item[kSecAttrLabel as String] = "照卷 API " + String(id.prefix(8))
        guard SecItemAdd(item as CFDictionary, nil) == errSecSuccess else { throw unavailable }
        return id
    }
    func resolve(_ id: String, provider: String, base: String) throws -> String {
        var request = try query(id)
        request[kSecReturnData as String] = true
        request[kSecMatchLimit as String] = kSecMatchLimitOne
        var result: CFTypeRef?
        let code = SecItemCopyMatching(request as CFDictionary, &result)
        if code == errSecItemNotFound { throw CloudError("未找到已保存的密钥，请在模型设置中重新填写 API Key。") }
        guard code == errSecSuccess, let bytes = result as? Data, let raw = Data(base64Encoded: bytes),
              let record = try? JSONDecoder().decode(Record.self, from: raw) else { throw unavailable }
        guard record.provider == provider, record.base == base else {
            throw CloudError("服务地址已变更，请重新填写 API Key。")
        }
        return record.key
    }
    func remove(_ id: String) throws {
        let code = SecItemDelete(try query(id) as CFDictionary)
        guard code == errSecSuccess || code == errSecItemNotFound else { throw unavailable }
    }
}
