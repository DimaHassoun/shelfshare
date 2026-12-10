package com.shelfshare.backend.location;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record CityResponse(int code, String nameEn, String nameHe) {
}
