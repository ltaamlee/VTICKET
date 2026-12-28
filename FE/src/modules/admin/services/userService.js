import { apiRequest } from "../../../services/api";


export function getUserStats(){
    return apiRequest("/admin/user-stats", {
        method: "GET",
    });
}

export function getUsers({page = 1, pageSize, keyword = "", role = "", status = ""} = {}){
    const params = new URLSearchParams({
		page: String(page),
		keyword,
		role,
		status,
	});
	// Không gửi pageSize khi caller không chỉ định -> BE dùng cấu hình hệ thống.
	if (pageSize !== undefined && pageSize !== null && pageSize !== "") {
		params.set("pageSize", String(pageSize));
	}

	return apiRequest(`/admin/users?${params.toString()}`, {
		method: "GET",
	})
}

export function getUserById(id){
    return apiRequest(`/admin/users/${id}`, {
        method: "GET",
    });
}

// Tra đúng tài khoản theo email đã đăng ký (trang hỗ trợ)
export function findUserByEmail(email){
    const params = new URLSearchParams({ email: String(email || "") });
    return apiRequest(`/admin/users/lookup?${params.toString()}`, {
        method: "GET",
    });
}

export function updateUser(id, data){
    return apiRequest(`/admin/users/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
    });
}

export function deleteUser(id){
    return apiRequest(`/admin/users/${id}`, {
        method: "DELETE",
    })
}