/**Created By Dima H App BookShelf*/
import type { UserIdBrand } from "../../types/brand.ts";
import ComponentLibraryPage from "../../pages/LibraryPage/ComponentLibraryPage.tsx";
import { useState } from "react";
import TampletPage from "../../pages/TampletPage/TampletPage.tsx";

type Props = {
    UserId: UserIdBrand;
}
export default function LibraryPage({ UserId }: Props) {
    //**Use State */
    const [isCollapsed, setIsCollapsed] = useState(false);
    return (
        <>
        <TampletPage isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed}  ><ComponentLibraryPage UserId={UserId} /></TampletPage>
        </>
    );
}


