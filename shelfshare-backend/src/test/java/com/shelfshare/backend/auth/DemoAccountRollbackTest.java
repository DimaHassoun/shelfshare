package com.shelfshare.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.shelfshare.backend.demo.SampleLibrary;
import com.shelfshare.backend.support.AbstractIntegrationTest;

@ActiveProfiles("demo")
class DemoAccountRollbackTest extends AbstractIntegrationTest {

    @MockitoBean
    private SampleLibrary sampleLibrary;

    @Test
    void aFailingSampleLeavesNoUserRow() throws Exception {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        doThrow(new IllegalStateException("boom")).when(sampleLibrary).addFor(anyString());
        long before = userRepository.count();

        mvc.perform(post("/api/demo/accounts").with(cookieCsrf()))
                .andExpect(status().isInternalServerError());

        assertThat(userRepository.count()).isEqualTo(before);
    }
}