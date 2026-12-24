#include <iostream>
using namespace std;

int ciftTopla(int n)
{
    int toplam = 0;
    for (int i = 1; i <= n; i++)
    {
        if (i % 2 == 0)
        {
            toplam = toplam + i;
        }
    }
    return toplam;
}

int main()
{
    cout << ciftTopla(6) << endl;
    return 0;
}
