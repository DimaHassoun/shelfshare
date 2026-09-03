/**Created By Dima H App BookShelf*/
import type { UserIdBrand } from "../../types/brand.ts";
import ComponentLibraryPage from "../../pages/LibraryPage/ComponentLibraryPage.tsx";
import TampletPage from "../../pages/TampletPage/TampletPage.tsx";
import { useParams } from "react-router-dom";

type Props = {
    UserId?: UserIdBrand;
}

export default function LibraryPage({ UserId }: Props) {
    const { username } = useParams();
    return (
        <>
            <TampletPage>
                <ComponentLibraryPage UserId={UserId} username={username} />
            </TampletPage>
        </>
    );
}


